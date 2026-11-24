import type { NextFunction, Request, Response } from "express";
import type { KanaDetailParams, KanaQueryInput } from "@samido/shared";
import { getKanaDetail, getKanaList } from "./kana.service";

export async function handleGetKanaList(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = req.query as unknown as KanaQueryInput;
    const data = await getKanaList(query.script, req.user?.id);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function handleGetKanaDetail(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = req.params as unknown as KanaDetailParams;
    const decodedChar = decodeURIComponent(params.char);
    const data = await getKanaDetail(params.script, decodedChar);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}
