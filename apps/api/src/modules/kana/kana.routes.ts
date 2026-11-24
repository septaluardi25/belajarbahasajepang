import { Router } from "express";
import { kanaDetailParamsSchema, kanaQuerySchema } from "@samido/shared";
import { optionalAuth } from "../../middleware/optional-auth";
import { validate } from "../../middleware/validate";
import { handleGetKanaDetail, handleGetKanaList } from "./kana.controller";

export const kanaRouter = Router();

kanaRouter.get(
  "/",
  optionalAuth,
  validate({ query: kanaQuerySchema }),
  handleGetKanaList,
);

kanaRouter.get(
  "/:script/:char",
  validate({ params: kanaDetailParamsSchema }),
  handleGetKanaDetail,
);
