import "server-only";
import { parseServerEnv } from "../config/server-env";

const serverEnv = parseServerEnv(process.env);

export { serverEnv };
