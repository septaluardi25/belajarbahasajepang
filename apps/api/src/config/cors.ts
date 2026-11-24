import type { CorsOptions } from "cors";
import { env } from "./env";

const allowedOrigins = env.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (
  env.NODE_ENV !== "production" &&
  !allowedOrigins.includes("http://localhost:4173")
) {
  allowedOrigins.push("http://localhost:4173");
}

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin tidak diizinkan oleh kebijakan CORS"));
  },
  credentials: true,
};
