import test from "node:test";
import assert from "node:assert/strict";
import { buildUnsubscribeUrl, isValidUnsubscribe, signUnsubscribe } from "../lib/email-unsubscribe.ts";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";

test("a generated link verifies for its own user only", () => {
  const { searchParams } = new URL(buildUnsubscribeUrl("https://example.com", "user-a"));
  assert.equal(isValidUnsubscribe(searchParams.get("id"), searchParams.get("sig")), true);
  assert.equal(isValidUnsubscribe("user-b", searchParams.get("sig")), false);
});

test("malformed signatures are rejected without throwing", () => {
  for (const sig of ["", "x", "ñ".repeat(43), `${signUnsubscribe("user-a")}x`]) {
    assert.equal(isValidUnsubscribe("user-a", sig), false);
  }
});

test("signing fails when the key is missing", () => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.throws(() => signUnsubscribe("user-a"));
  process.env.SUPABASE_SERVICE_ROLE_KEY = key;
});
