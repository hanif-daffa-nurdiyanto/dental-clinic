import assert from "node:assert/strict";
import test from "node:test";
import { safePortalPath } from "../modules/auth/redirects";

test("post-login paths allow portal destinations and reject redirect/loop targets", () => {
  for (const path of ["/", "/settings", "/dental-record/owned-visit-123", "/my-appointments/cleaning-oct-2026", "/my-appointments/cleaning-oct-2026/reschedule", "/book-appointment?service=cleaning"]) assert.equal(safePortalPath(path), path);
  for (const path of [undefined, ["/settings"], "https://untrusted.invalid", "//untrusted.invalid", "/\\untrusted.invalid", "/login", "/create-account", "/api/auth/sign-out", "/settings\n", "/unknown"]) assert.equal(safePortalPath(path), "/");
});
