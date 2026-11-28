import assert from "node:assert/strict";
import test from "node:test";
import { parseServerEnv, requireAuthEnv, EnvironmentError } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const sample = { DATABASE_URL: "postgresql://user:sample@localhost:5432/dental_test" };

test("safe defaults and case-insensitive boolean flags", () => {
  const env = parseServerEnv({ ...sample, MODE_DEMO: " TRUE " });
  assert.equal(env.MODE_DEMO, true);
  assert.equal(env.DATABASE_TARGET, "unclassified");
  assert.equal(env.DB_MAINTENANCE_ENABLED, false);
  assert.equal(env.DATABASE_POOL_MAX, 5);
  assert.equal(env.BETTER_AUTH_SECRET, undefined);
});

test("invalid env reports field names without input values", () => {
  const secret = "do-not-print-this";
  assert.throws(() => parseServerEnv({ DATABASE_URL: `https://user:${secret}@example.com/db`, APP_URL: secret, MODE_DEMO: secret, BETTER_AUTH_SECRET: secret }), (error: unknown) => {
    assert.ok(error instanceof EnvironmentError);
    for (const field of ["DATABASE_URL", "APP_URL", "MODE_DEMO", "BETTER_AUTH_SECRET"]) assert.ok(error.message.includes(field));
    assert.ok(!error.message.includes(secret));
    assert.ok(!error.message.includes("example.com"));
    return true;
  });
});

test("missing database name and invalid pool limits are rejected", () => {
  assert.throws(() => parseServerEnv({ DATABASE_URL: "postgresql://localhost/" }), EnvironmentError);
  assert.throws(() => parseServerEnv({ ...sample, DATABASE_POOL_MAX: "0" }), EnvironmentError);
});

test("authentication requires a secret even though database-only commands do not", () => {
  assert.throws(() => requireAuthEnv(parseServerEnv(sample)), EnvironmentError);
  const config = requireAuthEnv(parseServerEnv({ ...sample, BETTER_AUTH_SECRET: "synthetic-test-secret-".repeat(3) }));
  assert.equal(config.baseURL, "http://localhost:3000");
});

test("maintenance defaults and production targets fail closed", () => {
  assert.throws(() => assertDevelopmentMaintenanceTarget(parseServerEnv(sample)), /maintenance blocked/);
  const enabled = { ...sample, DB_MAINTENANCE_ENABLED: "true", DB_EXPECTED_DATABASE: "dental_test" };
  assert.throws(() => assertDevelopmentMaintenanceTarget(parseServerEnv({ ...enabled, DATABASE_TARGET: "production" })), /maintenance blocked/);
  assert.throws(() => assertDevelopmentMaintenanceTarget(parseServerEnv({ ...enabled, DATABASE_TARGET: "test", NODE_ENV: "production" })), /maintenance blocked/);
});

test("maintenance checks both application and direct database names", () => {
  const enabled = { ...sample, DATABASE_TARGET: "test", DB_MAINTENANCE_ENABLED: "true", DB_EXPECTED_DATABASE: "dental_test" };
  assert.doesNotThrow(() => assertDevelopmentMaintenanceTarget(parseServerEnv(enabled)));
  assert.throws(() => assertDevelopmentMaintenanceTarget(parseServerEnv({ ...enabled, DIRECT_URL: "postgresql://localhost/other_database" })), /does not match/);
});
