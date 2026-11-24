import { Router } from "express";
import { loginSchema, registerSchema } from "@samido/shared";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/require-auth";
import { loginRateLimiter } from "../../middleware/rate-limit";
import {
  handleGetMe,
  handleLogin,
  handleLogout,
  handleRefresh,
  handleRegister,
} from "./auth.controller";

export const authRouter = Router();

authRouter.post(
  "/register",
  validate({ body: registerSchema }),
  handleRegister,
);

authRouter.post(
  "/login",
  validate({ body: loginSchema }),
  loginRateLimiter,
  handleLogin,
);

authRouter.post("/refresh", handleRefresh);
authRouter.post("/logout", handleLogout);
authRouter.get("/me", requireAuth, handleGetMe);
