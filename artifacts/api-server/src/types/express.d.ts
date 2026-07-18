import type { Actor } from "./index";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Resolved acting identity (populated by the RBAC middleware). */
      actor?: Actor;
    }
  }
}

export {};
