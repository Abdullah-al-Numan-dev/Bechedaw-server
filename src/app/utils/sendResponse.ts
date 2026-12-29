import type { Response } from "express";

interface ApiResponse<T> {
  statusCode?: number;
  message: string;
  data?: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

export const sendResponse = <T>(
  res: Response,
  { statusCode = 200, message, data, meta }: ApiResponse<T>,
) => {
  res.status(statusCode).json({ success: true, message, meta, data });
};