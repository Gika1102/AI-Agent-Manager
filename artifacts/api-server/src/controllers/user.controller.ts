import type { Request, Response } from "express";
import { userService } from "../services/user.service";
import { requestMeta } from "../utils/request-meta";
import { AppError } from "../utils/http-error";
import type {
  CreateUserInput,
  UpdateUserInput,
} from "../services/user.service";

/** Thin user-management controllers — delegate to the user service. */
export const userController = {
  async list(_req: Request, res: Response): Promise<void> {
    res.json(await userService.list());
  },

  async getById(req: Request, res: Response): Promise<void> {
    const user = await userService.getById(String(req.params["id"]));
    res.json(user);
  },

  async create(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const created = await userService.create(
      req.body as CreateUserInput,
      actor,
      requestMeta(req),
    );
    res.status(201).json(created);
  },

  async update(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const updated = await userService.update(
      String(req.params["id"]),
      req.body as UpdateUserInput,
      actor,
      requestMeta(req),
    );
    res.json(updated);
  },

  async remove(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    await userService.remove(String(req.params["id"]), actor, requestMeta(req));
    res.status(204).send();
  },
};
