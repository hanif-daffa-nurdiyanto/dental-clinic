import { loadEnvConfig } from "@next/env";

const loadEnvironment = () => {
  let failed = false;
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production", {
    info: () => {},
    error: () => { failed = true; },
  });
  if (failed) throw new Error("Environment files could not be loaded. Check their syntax; values are hidden.");
};

export { loadEnvironment };
