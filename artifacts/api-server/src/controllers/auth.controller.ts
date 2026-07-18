import type { Request, Response } from "express";
import { authService } from "../services/auth.service";
import { requestMeta } from "../utils/request-meta";
import { AppError } from "../utils/http-error";

/** Thin auth controllers — delegate to the auth service. */
export const authController = {
  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body as { email: string; password: string };
    const result = await authService.login(
      { email, password },
      requestMeta(req),
    );
    res.json(result);
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body as { refreshToken: string };
    const result = await authService.refresh({ refreshToken }, requestMeta(req));
    res.json(result);
  },

  async logout(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const { refreshToken } = req.body as { refreshToken: string };
    await authService.logout({ refreshToken }, actor, requestMeta(req));
    res.json({ success: true });
  },

  async me(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const result = await authService.me(actor.id);
    res.json(result);
  },
};
