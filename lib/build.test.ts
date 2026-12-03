import { test } from "node:test";
import assert from "node:assert/strict";
import { buildId } from "./build.ts";

test("buildId is the commit Vercel built from", () => {
  assert.equal(buildId({ VERCEL_GIT_COMMIT_SHA: "abc123" }), "abc123");
});

test("buildId is 'dev' when no commit is set", () => {
  assert.equal(buildId({}), "dev");
});
