import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import { userService } from "./user.service.js";
import { listUsersSchema } from "./user.validation.js";

export const userController = {
  getMe: async (req: Request, res: Response) => {
    const data = await userService.getById(req.user!.id);
    sendResponse(res, { message: "Profile retrieved", data });
  },

  updateMe: async (req: Request, res: Response) => {
    const data = await userService.updateProfile(req.user!, req.body);
    sendResponse(res, { message: "Profile updated", data });
  },

  list: async (req: Request, res: Response) => {
    const { users, meta } = await userService.list(listUsersSchema.parse(req.query));
    sendResponse(res, { message: "Users retrieved", data: users, meta });
  },

  getOne: async (req: Request, res: Response) => {
    const data = await userService.getById(String(req.params.id));
    sendResponse(res, { message: "User retrieved", data });
  },

  setBan: async (req: Request, res: Response) => {
    const data = await userService.setBan(String(req.params.id), req.body.isBanned);
    sendResponse(res, { message: req.body.isBanned ? "User banned" : "User unbanned", data });
  },

  promote: async (req: Request, res: Response) => {
    const data = await userService.promoteToSeller(String(req.params.id));
    sendResponse(res, { message: "User promoted to seller", data });
  },
};