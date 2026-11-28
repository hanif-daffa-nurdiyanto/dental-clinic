import "server-only";
import { cache } from "react";
import { createQueryClient } from "./query-client";

// React cache is request-scoped in RSC, never a module-global patient cache.
const getRequestQueryClient = cache(() => createQueryClient());

export { getRequestQueryClient };
