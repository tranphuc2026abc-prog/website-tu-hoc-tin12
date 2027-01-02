const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 256 * 1024;
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const asText = value => typeof value === "string" ? value.trim() : "";
const passwordBytes = value => new TextEncoder().encode(value).byteLength;
async function readBody(req) {
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) throw Object.assign(new Error("too large"), { status: 413 });
  if (!req.body) throw new Error("missing body");
  const reader = req.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw Object.assign(new Error("too large"), { status: 413 });
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally { reader.releaseLock(); }
  return JSON.parse(text);
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" } });

function getKeys(getEnv) {
  let secret = getEnv("SUPABASE_SERVICE_ROLE_KEY") || "";
  let publishable = getEnv("SUPABASE_ANON_KEY") || "";
  try {
    const values = JSON.parse(getEnv("SUPABASE_SECRET_KEYS") || "{}");
    secret = secret || values.default || Object.values(values)[0] || "";
  } catch (_) {}
  try {
    const values = JSON.parse(getEnv("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    publishable = publishable || values.default || Object.values(values)[0] || "";
  } catch (_) {}
  return { secret, publishable: publishable || secret };
}

export function createStudentAccountHandler({ getEnv, fetch: fetchImpl = globalThis.fetch }) {
  const fetch = fetchImpl;
  return async function handleRequest(req) {
    try {
      if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
      if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

      const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
      if (!bearer) return reply({ error: "Bạn cần đăng nhập." }, 401);

      const url = getEnv("SUPABASE_URL");
      const { secret, publishable } = getKeys(getEnv);
      if (!url || !secret || !publishable) return reply({ error: "Máy chủ chưa được cấu hình." }, 500);

      const callerResponse = await fetch(url + "/auth/v1/user", {
        headers: { apikey: publishable, Authorization: "Bearer " + bearer[1] }
      });
      if (!callerResponse.ok) return reply({ error: "Phiên đăng nhập không hợp lệ." }, 401);
      const caller = await callerResponse.json();
      if (!UUID.test(caller?.id ?? "")) return reply({ error: "Phiên đăng nhập không hợp lệ." }, 401);

      // Legacy service_role keys are JWTs. New sb_secret keys are sent only as apikey.
      const adminHeaders = {
        apikey: secret,
        "Content-Type": "application/json"
      };
      if (secret.startsWith("eyJ")) adminHeaders.Authorization = "Bearer " + secret;

      const profileResponse = await fetch(
        url + "/rest/v1/profiles?id=eq." + encodeURIComponent(caller.id) + "&select=id,role",
        { headers: adminHeaders }
      );
      const profiles = await profileResponse.json();
      if (!profileResponse.ok || !Array.isArray(profiles) || profiles[0]?.role !== "teacher" || profiles[0]?.id !== caller.id) {
        return reply({ error: "Chỉ giáo viên đã được phân quyền mới được cấp tài khoản." }, 403);
      }

      let body;
      try { body = await readBody(req); } catch (error) { return reply({ error: "Dữ liệu không hợp lệ hoặc vượt giới hạn." }, error?.status === 413 ? 413 : 400); }
      if (!isRecord(body)) return reply({ error: "Dữ liệu không hợp lệ." }, 400);
      const action = body.action ?? "create";
      if (!["create", "reset_password", "reset_password_bulk"].includes(action)) {
        return reply({ error: "Thao tác không được hỗ trợ." }, 400);
      }
      const bulk = Array.isArray(body.students);
      if ((body.students !== undefined && !bulk) || (action === "reset_password_bulk" && !bulk) || (action === "reset_password" && bulk)) {
        return reply({ error: "Danh sách học sinh không hợp lệ." }, 400);
      }
      const inputRows = bulk ? body.students : [body];
      if (!inputRows.length || inputRows.length > 100 || (action === "reset_password_bulk" && inputRows.length > 25)) {
        return reply({ error: "Mỗi lần tối đa 100 học sinh khi tạo mới và 25 khi cấp lại mật khẩu." }, 400);
      }

      const classResponse = await fetch(
        url + "/rest/v1/teacher_classes?teacher_id=eq." + encodeURIComponent(caller.id) + "&select=class_name",
        { headers: adminHeaders }
      );
      const assignedRows = await classResponse.json();
      if (!classResponse.ok || !Array.isArray(assignedRows)) {
        return reply({ error: "Không thể kiểm tra danh sách lớp được phân công." }, 500);
      }
      const assigned = new Set(assignedRows.filter(x => typeof x?.class_name === "string").map(x => x.class_name));

      // A teacher may reset a student's password only when that student belongs
      // to one of the teacher's assigned classes. Never return or read old passwords.
      async function resetOne(row) {
        if (!isRecord(row)) return { success: false, status: 400, error: "Dữ liệu không hợp lệ." };
        const userId = typeof row.user_id === "string" ? row.user_id.trim().toLowerCase() : "";
        const newPassword = typeof row.password === "string" ? row.password : "";
        const fail = (error, status = 400) => ({ success: false, user_id: userId, error, status });
        if (!UUID.test(userId) || newPassword.length < 12 || passwordBytes(newPassword) > 72) {
          return fail("Thông tin đặt lại mật khẩu không hợp lệ.");
        }
        const studentResponse = await fetch(
          url + "/rest/v1/profiles?id=eq." + encodeURIComponent(userId) + "&select=id,display_name,student_code,class_name,role",
          { headers: adminHeaders }
        );
        const studentRows = await studentResponse.json();
        if (!studentResponse.ok) return fail("Không kiểm tra được hồ sơ học sinh.", 500);
        const student = Array.isArray(studentRows) ? studentRows[0] : null;
        if (!student || student.id !== userId || student.role !== "student" || !assigned.has(student.class_name)) {
          return fail("Không tìm thấy học sinh thuộc lớp được phân công cho thầy/cô.", 403);
        }
        // Fetch the legacy login before any password mutation: an error after a
        // successful password change must not make the client discard the new password.
        let login = student.student_code || "";
        if (!login) {
          const authUserResponse = await fetch(
            url + "/auth/v1/admin/users/" + encodeURIComponent(userId),
            { headers: adminHeaders }
          );
          const authUser = authUserResponse.ok ? await authUserResponse.json() : null;
          login = authUser?.email || "";
          if (!login) return fail("Không xác định được tên đăng nhập của học sinh.", 500);
        }
        const updateResponse = await fetch(
          url + "/auth/v1/admin/users/" + encodeURIComponent(userId),
          {
            method: "PUT",
            headers: adminHeaders,
            body: JSON.stringify({ password: newPassword })
          }
        );
        if (!updateResponse.ok) {
          return fail("Không thể cập nhật mật khẩu.");
        }
        return {
          success: true, user_id: student.id, login_identifier: login,
          student: { id: student.id, display_name: student.display_name, student_code: student.student_code,
            class_name: student.class_name, login_identifier: login }
        };
      }

      if (action === "reset_password") {
        const result = await resetOne(body);
        if (!result.success) return reply({ error: result.error }, result.status);
        return reply(result);
      }
      if (action === "reset_password_bulk") {
        // Reject duplicate IDs before any writes. The dashboard correlates results by
        // user_id, so mixed success/failure entries for the same ID would lose credentials.
        const ids = inputRows.map(row => isRecord(row) && typeof row.user_id === "string" ? row.user_id.trim().toLowerCase() : "");
        const validIds = ids.filter(id => UUID.test(id));
        if (new Set(validIds).size !== validIds.length) {
          return reply({ error: "Học sinh bị trùng trong danh sách; chưa thay đổi mật khẩu." }, 400);
        }
        const results = [];
        for (const [i, row] of inputRows.entries()) {
          const id = ids[i];
          try {
            const { status, ...result } = await resetOne(row);
            results.push(result);
          } catch (_) {
            results.push({ success: false, user_id: id, error: "Không thể xác nhận kết quả. Kiểm tra trạng thái trước khi thử lại." });
          }
        }
        return reply({ success: results.every(x => x.success), total: results.length,
          updated: results.filter(x => x.success).length, failed: results.filter(x => !x.success).length, results });
      }

      const seen = new Set();

      async function createOne(row) {
        if (!isRecord(row)) return { success: false, error: "Dữ liệu học sinh không hợp lệ." };
        const display_name = asText(row.display_name);
        const student_code = asText(row.student_code);
        const birth_date = asText(row.birth_date);
        const legacyEmail = asText(row.email).toLowerCase();
        const email = student_code
          ? "hs-" + student_code.toLowerCase() + "@students.example.com"
          : legacyEmail;
        const password = typeof row.password === "string" ? row.password : "";
        const class_name = asText(row.class_name);

        const validCode = /^[A-Za-z0-9][A-Za-z0-9_-]{0,49}$/.test(student_code);
        const validDate = /^\d{4}-\d{2}-\d{2}$/.test(birth_date) &&
          Number.isFinite(Date.parse(birth_date)) &&
          new Date(birth_date + "T00:00:00Z").toISOString().slice(0, 10) === birth_date;
        if (!display_name || display_name.length > 100 || email.length > 254 ||
            (student_code ? (!validCode || !validDate) : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
            password.length < 8 || passwordBytes(password) > 72 ||
            !class_name || class_name.length > 40) {
          return { success: false, student_code, display_name, birth_date, class_name,
            error: "Dữ liệu không hợp lệ (mã học sinh, họ tên, ngày sinh, lớp hoặc mật khẩu 8–72 ký tự)." };
        }
        if (!assigned.has(class_name)) {
          return { success: false, student_code, display_name, birth_date, class_name, error: "Lớp chưa được phân công cho giáo viên." };
        }

        const duplicateKey = student_code ? "code:" + student_code.toLowerCase() : "email:" + email;
        if (seen.has(duplicateKey)) {
          return { success: false, student_code, display_name, birth_date, class_name, error: "Mã học sinh/email bị trùng trong file tải lên." };
        }
        seen.add(duplicateKey);

        if (student_code) {
          const duplicateResponse = await fetch(
            url + "/rest/v1/profiles?student_code=eq." + encodeURIComponent(student_code) + "&select=id",
            { headers: adminHeaders }
          );
          const duplicateRows = await duplicateResponse.json();
          if (!duplicateResponse.ok) {
            return { success: false, student_code, display_name, birth_date, class_name, error: "Không kiểm tra được mã học sinh trong cơ sở dữ liệu." };
          }
          if (Array.isArray(duplicateRows) && duplicateRows.length) {
            return { success: false, student_code, display_name, birth_date, class_name, error: "Mã học sinh đã được cấp tài khoản." };
          }
        }

        const createResponse = await fetch(url + "/auth/v1/admin/users", {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({
            email, password, email_confirm: true,
            user_metadata: { display_name, ...(student_code ? { student_code } : {}) }
          })
        });
        const user = await createResponse.json();
        if (!createResponse.ok) {
          return {
            success: false, student_code, display_name, birth_date, class_name,
            error: "Mã học sinh/email đã tồn tại hoặc không thể tạo tài khoản."
          };
        }

        const profilePayload = { display_name, role: "student", class_name };
        if (student_code) {
          profilePayload.student_code = student_code;
          profilePayload.birth_date = birth_date;
        }
        if (!UUID.test(user?.id ?? "")) return {
          success: false, student_code, display_name, birth_date, class_name,
          error: "Máy chủ chưa xác nhận được tài khoản vừa tạo. Quản trị viên cần kiểm tra."
        };
        let profileResponse, updated;
        try {
          profileResponse = await fetch(
          url + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) + "&select=id",
          {
            method: "PATCH",
            headers: { ...adminHeaders, Prefer: "return=representation" },
            body: JSON.stringify(profilePayload)
          }
        );
          updated = await profileResponse.json();
        } catch (_) {}
        if (!profileResponse?.ok || !Array.isArray(updated) || updated[0]?.id !== user.id) {
          let rolledBack = false;
          try {
            const rollbackResponse = await fetch(url + "/auth/v1/admin/users/" + encodeURIComponent(user.id), {
              method: "DELETE", headers: adminHeaders
            });
            rolledBack = rollbackResponse.ok;
          } catch (_) {}
          return {
            success: false, student_code, display_name, birth_date, class_name,
            error: rolledBack ? "Không gán được hồ sơ/lớp; tài khoản vừa tạo đã được hoàn tác." : "Không gán được hồ sơ/lớp và chưa thể xác nhận hoàn tác. Quản trị viên phải kiểm tra các tài khoản vừa tạo."
          };
        }

        return {
          success: true, user_id: user.id, student_code, display_name, birth_date, class_name, password,
          ...(student_code ? {} : { email })
        };
      }

      if (!bulk) {
        const result = await createOne(body);
        return result.success ? reply(result, 201) : reply({ error: result.error }, 400);
      }

      const results = [];
      for (const row of inputRows) {
        try { results.push(await createOne(row)); }
        catch (error) {
          results.push({
            success: false,
            student_code: String(row?.student_code ?? ""),
            display_name: String(row?.display_name ?? ""),
            birth_date: String(row?.birth_date ?? ""),
            class_name: String(row?.class_name ?? ""),
            error: "Không thể xác nhận kết quả. Kiểm tra trạng thái trước khi thử lại."
          });
        }
      }
      return reply({
        success: results.every(x => x.success),
        total: results.length,
        created: results.filter(x => x.success).length,
        failed: results.filter(x => !x.success).length,
        results
      });
    } catch (_) {
      return reply({ error: "Không thể xác nhận kết quả. Kiểm tra trạng thái trước khi thử lại." }, 500);
    }
  };
}
