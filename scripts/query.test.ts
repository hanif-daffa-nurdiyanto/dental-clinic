import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { ApiError } from "../shared/api/contracts";
import { fetchApi } from "../shared/api/fetch-api";
import { createQueryClient, clearSessionCache } from "../shared/query/query-client";
import { queryKeys } from "../shared/query/query-keys";

const scope = { userId: "patient-a", sessionId: "session-a", workspaceId: null };

test("workspace replacement isolates resource caches and discovery from strict me queries", () => {
  const first = { ...scope, workspaceId: "workspace-a" };
  const second = { ...scope, workspaceId: "workspace-b" };
  const client = createQueryClient();
  try {
    const key = queryKeys.resource(first, "patient-a", "appointments");
    client.setQueryData(key, ["private appointment"]);
    assert.equal(client.getQueryData(queryKeys.resource(second, "patient-a", "appointments")), undefined);
    assert.notDeepEqual(queryKeys.workspace(first), queryKeys.me(first));
    assert.notDeepEqual(queryKeys.workspace(first), queryKeys.workspace(second));
  } finally { client.clear(); }
});

test("fresh data is reused, but another request/client never inherits it", async () => {
  const client = createQueryClient();
  const other = createQueryClient();
  let requests = 0;
  const options = { queryKey: queryKeys.me(scope), queryFn: async () => ({ owner: scope.userId, count: ++requests }) };
  try {
    const first = await client.fetchQuery(options);
    assert.equal((await client.fetchQuery(options)).count, first.count);
    assert.equal(requests, 1);
    assert.equal(other.getQueryData(options.queryKey), undefined);
    await client.fetchQuery({ queryKey: queryKeys.me({ ...scope, sessionId: "another-session" }), queryFn: async () => ({ owner: "another-session" }) });
    assert.equal(client.getQueryData<{ owner: string }>(options.queryKey)?.owner, "patient-a");
  } finally { client.clear(); other.clear(); }
});

test("logout cancels in-flight work and clears query and mutation data", async () => {
  const client = createQueryClient();
  client.setQueryData(queryKeys.me(scope), { private: true });
  let release: () => void = () => {};
  let aborted = false;
  const pending = client.fetchQuery({ queryKey: [...queryKeys.session(scope), "pending"], queryFn: ({ signal }) => new Promise<string>((resolve) => {
    release = () => resolve("old session response");
    signal.addEventListener("abort", () => { aborted = true; });
  }) }).catch(() => undefined);
  await clearSessionCache(client);
  release();
  await pending;
  assert.equal(aborted, true);
  assert.equal(client.getQueryCache().getAll().length, 0);
  assert.equal(client.getMutationCache().getAll().length, 0);
});

test("401 purges private cache and does not retry", async () => {
  let refreshed = false;
  let requests = 0;
  const client = createQueryClient({ onUnauthorized: () => { refreshed = true; } });
  client.setQueryData(queryKeys.me(scope), { private: true });
  await assert.rejects(() => client.fetchQuery({ queryKey: [...queryKeys.session(scope), "expired"], queryFn: async () => { requests += 1; throw new ApiError(401, "UNAUTHENTICATED", "Authentication required."); } }));
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(requests, 1);
  assert.equal(refreshed, true);
  assert.equal(client.getQueryCache().getAll().length, 0);
});

test("network/server reads retry once, validation failures never retry", async () => {
  const client = createQueryClient();
  let reads = 0;
  await assert.rejects(() => client.fetchQuery({ queryKey: ["server-failure"], retryDelay: 0, queryFn: async () => { reads += 1; throw new ApiError(503, "UNAVAILABLE", "Unavailable."); } }));
  assert.equal(reads, 2);
  let invalid = 0;
  await assert.rejects(() => client.fetchQuery({ queryKey: ["invalid"], queryFn: async () => { invalid += 1; throw new ApiError(422, "VALIDATION_ERROR", "Invalid fields."); } }));
  assert.equal(invalid, 1);
  assert.equal(client.getDefaultOptions().mutations?.retry, false);
  client.clear();
});

test("fetcher validates envelopes and never returns malformed payloads", async () => {
  const schema = z.object({ name: z.string() });
  const good: typeof fetch = async (_url, options) => { assert.equal(options?.credentials, "same-origin"); assert.equal(options?.cache, "no-store"); return Response.json({ data: { name: "Patient" } }); };
  assert.deepEqual(await fetchApi("/api/me", { schema, transport: good }), { name: "Patient" });
  await assert.rejects(() => fetchApi("/api/me", { schema, transport: async () => Response.json({ data: { name: 123 } }) }), (error: unknown) => error instanceof ApiError && error.code === "INVALID_RESPONSE");
  await assert.rejects(() => fetchApi("https://external.example/api/me", { schema }), (error: unknown) => error instanceof ApiError && error.code === "INVALID_API_PATH");
  await assert.rejects(() => fetchApi("/api/me", { schema, transport: async () => new Response("<html>private debug content</html>", { status: 500 }) }), (error: unknown) => error instanceof ApiError && !error.message.includes("private debug content"));
});
