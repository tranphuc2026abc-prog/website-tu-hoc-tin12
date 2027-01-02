import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createStudentAccountHandler } from "./handler.mjs";

Deno.serve(createStudentAccountHandler({ getEnv: (name: string) => Deno.env.get(name) }));
