import { test } from "node:test";
import assert from "node:assert/strict";
import { createStudentAccountHandler } from "../supabase/functions/create-student-account/handler.mjs";

const TEACHER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const STUDENT = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const OUTSIDE = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const SECOND = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const LEGACY = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const NEW = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const PASSWORD = "fake-test-12345!";
const response = (body, status = 200) => Response.json(body, { status });
function fixture({ callerRole = "teacher", authenticated = true, patchFails = false, rollbackFails = false, legacyLookupFails = false } = {}) {
  const calls = [], profiles = {
    [TEACHER]: { id: TEACHER, role: callerRole, class_name: null },
    [STUDENT]: { id: STUDENT, role: "student", class_name: "12A1", display_name: "Sample", student_code: "HS1" },
    [OUTSIDE]: { id: OUTSIDE, role: "student", class_name: "12A2", display_name: "Outside", student_code: "HS2" },
    [SECOND]: { id: SECOND, role: "student", class_name: "12A1", display_name: "Sample 2", student_code: "HS3" },
    [LEGACY]: { id: LEGACY, role: "student", class_name: "12A1", display_name: "Legacy", student_code: null },
  };
  const handle = createStudentAccountHandler({
    getEnv: key => ({ SUPABASE_URL: "https://fake.invalid", SUPABASE_SERVICE_ROLE_KEY: "test-secret", SUPABASE_ANON_KEY: "test-publishable" })[key],
    fetch: async (input, options = {}) => {
      const u = new URL(input), method = options.method || "GET";
      const data = options.body ? JSON.parse(options.body) : null;
      calls.push({ path: u.pathname, id: u.searchParams.get("id")?.slice(3), method, data });
      if (u.pathname === "/auth/v1/user") return authenticated ? response({ id: TEACHER }) : response({}, 401);
      if (u.pathname === "/rest/v1/teacher_classes") return response([{ class_name: "12A1" }]);
      if (u.pathname === "/rest/v1/profiles") {
        if (method === "PATCH") return patchFails ? response({ msg: "PRIVATE RAW ERROR" }, 400) : response([{ id: NEW }]);
        if (u.searchParams.has("student_code")) return response([]);
        const profile = profiles[u.searchParams.get("id")?.slice(3)]; return response(profile ? [profile] : []);
      }
      if (u.pathname.startsWith("/auth/v1/admin/users")) {
        if (method === "GET") return legacyLookupFails ? response({}, 500) : response({ email: "legacy@invalid.example" });
        if (method === "POST") return response({ id: NEW }, 201);
        if (method === "DELETE") return response({}, rollbackFails ? 500 : 200);
        if (method === "PUT") return response({ id: u.pathname.split("/").at(-1) });
      }
      assert.fail("Unexpected mocked request: " + u.pathname);
    },
  });
  const send = (body, { auth = true, method = "POST", header = {} } = {}) =>
    handle(new Request("https://edge.invalid/", { method, headers: {
      ...auth && { Authorization: "Bearer test-token" }, ...header
    }, body: method === "POST" ? JSON.stringify(body) : undefined }));
  const writes = () => calls.filter(c => ["POST", "PUT", "PATCH", "DELETE"].includes(c.method));
  return { send, calls, writes };
}
const create = (extra = {}) => ({ display_name: "Synthetic example", student_code: "HS4", birth_date: "2010-01-01", password: PASSWORD, class_name: "12A1", ...extra });
const reset = (id = STUDENT) => ({ user_id: id, password: PASSWORD });

test("no token and invalid token: no privileged mutation", async () => {
  const noToken = fixture();
  assert.equal((await noToken.send(create(), { auth: false })).status, 401);
  assert.equal(noToken.calls.length, 0);
  const invalid = fixture({ authenticated: false });
  assert.equal((await invalid.send(create())).status, 401);
  assert.deepEqual(invalid.writes(), []);
});
test("non-teacher caller cannot create or reset", async () => {
  const f = fixture({ callerRole: "student" });
  assert.equal((await f.send(create())).status, 403);
  assert.equal((await f.send({ action: "reset_password", ...reset() })).status, 403);
  assert.equal(f.writes().length, 0);
});
test("class-based authorization checked server-side for account creation and reset", async () => {
  const f = fixture();
  assert.equal((await f.send(create({ class_name: "12A2" }))).status, 400);
  assert.equal((await f.send({ action: "reset_password", ...reset(OUTSIDE) })).status, 403);
  assert.equal((await f.send({ action: "reset_password", ...reset(TEACHER) })).status, 403);
  assert.equal(f.writes().length, 0);
});
test("valid creation preserves client schema and disables caching", async () => {
  const f = fixture(), r = await f.send(create());
  assert.equal(r.status, 201);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const result = await r.json();
  assert.equal(result.user_id, NEW);
  assert.equal(result.password, PASSWORD);
  assert.deepEqual(f.writes().map(c => c.method), ["POST", "PATCH"]);
  assert.equal(f.writes()[1].data.role, "student");
});
test("reset returns no plaintext password; legacy login resolved before mutation", async () => {
  const f = fixture(), r = await f.send({ action: "reset_password", ...reset(LEGACY) });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const result = await r.json();
  assert.equal(result.student.login_identifier, "legacy@invalid.example");
  assert.doesNotMatch(JSON.stringify(result), new RegExp(PASSWORD));
  const adminCalls = f.calls.filter(c => c.path.startsWith("/auth/v1/admin/users"));
  assert.deepEqual(adminCalls.map(c => c.method), ["GET", "PUT"]);
});
test("legacy lookup failure never changes password", async () => {
  const f = fixture({ legacyLookupFails: true });
  const r = await f.send({ action: "reset_password", ...reset(LEGACY) });
  assert.equal(r.status, 500);
  assert.equal(f.writes().length, 0);
});
test("bulk reset returns per-row results; outside class and malformed inputs untouched", async () => {
  const f = fixture(), r = await f.send({ action: "reset_password_bulk", students: [reset(), reset(OUTSIDE), null, reset(SECOND)] });
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.equal(result.updated, 2);
  assert.equal(result.failed, 2);
  assert.equal(result.results[0].user_id, STUDENT);
  assert.equal(result.results[0].login_identifier, "HS1");
  assert.equal(result.results[1].success, false);
  assert.equal(result.results[2].success, false);
  assert.equal(result.results[3].user_id, SECOND);
  assert.equal(f.writes().length, 2);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(PASSWORD));
});
test("duplicate reset IDs rejected before mutation, case-insensitive", async () => {
  const f = fixture(), r = await f.send({ action: "reset_password_bulk", students: [reset(), reset(STUDENT.toUpperCase())] });
  assert.equal(r.status, 400);
  assert.equal(f.writes().length, 0);
});
test("reject malformed body, action, size and batch count before writes", async () => {
  const f = fixture();
  for (const body of [null, [], { action: "unknown", ...create() }, { action: "reset_password", students: [reset()] }, { action: "reset_password_bulk", students: Array(26).fill(reset()) }]) {
    assert.equal((await f.send(body)).status, 400);
  }
  assert.equal((await f.send({ filler: "x".repeat(256 * 1024) })).status, 413);
  assert.equal(f.writes().length, 0);
});
test("malformed create row handled without terminating other rows", async () => {
  const f = fixture(), r = await f.send({ students: [null, create()] });
  const result = await r.json();
  assert.equal(result.failed, 1);
  assert.equal(result.created, 1);
});
test("invalid UUID and weak reset password cannot reach privileged write", async () => {
  const f = fixture();
  assert.equal((await f.send({ action: "reset_password", user_id: "a".repeat(36), password: PASSWORD })).status, 400);
  assert.equal((await f.send({ action: "reset_password", user_id: STUDENT, password: "weak" })).status, 400);
  assert.equal(f.writes().length, 0);
});
test("rollback result honest, upstream error text hidden", async () => {
  for (const rollbackFails of [true, false]) {
    const f = fixture({ patchFails: true, rollbackFails }), r = await f.send(create());
    const result = await r.json();
    assert.equal(r.status, 400);
    assert.equal(f.writes().at(-1).method, "DELETE");
    assert.doesNotMatch(result.error, /PRIVATE RAW ERROR/);
    assert.match(result.error, rollbackFails ? /chưa thể xác nhận hoàn tác/ : /đã được hoàn tác/);
  }
});
