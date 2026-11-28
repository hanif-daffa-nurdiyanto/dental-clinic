class AuthorizationError extends Error {
  readonly status: 401 | 403;
  readonly code: string;

  constructor(status: 401 | 403, code: string) {
    super(status === 401 ? "Authentication required." : "Patient access is unavailable.");
    this.name = "AuthorizationError";
    this.status = status;
    this.code = code;
  }
}

export { AuthorizationError };
