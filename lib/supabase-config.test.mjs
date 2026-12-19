import assert from "node:assert/strict";
import test from "node:test";
import { getMissingSupabaseEnv } from "./supabase-config.ts";

test("reports only names of missing Supabase variables", () => {
  assert.deepEqual(getMissingSupabaseEnv({}), [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ]);
});

test("accepts all required variables without exposing their values", () => {
  const secrets = {
    NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-key-value",
    SUPABASE_SERVICE_ROLE_KEY: "server-secret-value",
  };
  assert.deepEqual(getMissingSupabaseEnv(secrets), []);
  assert.equal(JSON.stringify(getMissingSupabaseEnv(secrets)).includes("value"), false);
});

test("treats placeholders as missing", () => {
  assert.deepEqual(
    getMissingSupabaseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder-key",
      SUPABASE_SERVICE_ROLE_KEY: "server-secret-value",
    }),
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]
  );
});

test("rejects a service-role key configured with a public prefix", () => {
  assert.deepEqual(
    getMissingSupabaseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-key-value",
      SUPABASE_SERVICE_ROLE_KEY: "server-secret-value",
      NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "should-not-be-public",
    }),
    [
      "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY (remove it; service-role keys must be server-only)",
    ]
  );
});
