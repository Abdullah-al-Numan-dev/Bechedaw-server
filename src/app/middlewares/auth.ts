import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { isValidObjectId } from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import type { Role } from "../modules/user/user.interface.js";
import { userRepository } from "../modules/user/user.repository.js";

const JWKS = createRemoteJWKSet(new URL("/api/auth/jwks", env.BETTER_AUTH_URL));

export const verifyToken: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    throw new AppError(401, "Authentication required");
  }

  const { payload } = await jwtVerify(token, JWKS, {
    issuer: env.BETTER_AUTH_URL,
    audience: env.BETTER_AUTH_URL,
  }).catch(() => {
    throw new AppError(401, "Invalid or expired token");
  });

  // Read the current record so bans and role changes apply immediately
  const user = isValidObjectId(payload.sub)
    ? await userRepository.findById(payload.sub as string)
    : null;

  if (!user) throw new AppError(401, "User no longer exists");
  if (user.isBanned) throw new AppError(403, "Your account has been banned");

  req.user = {
    id: String(user._id),
    email: user.email,
    role: user.role,
    sellerStatus: user.sellerStatus,
  };
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to do this");
    }
    next();
  };

export const requireApprovedSeller: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== "seller" || req.user.sellerStatus !== "approved") {
    throw new AppError(403, "An approved seller account is required");
  }
  next();
};