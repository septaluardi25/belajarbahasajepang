import type {
  KanaDetailData,
  KanaListData,
  KanaScript,
} from "@samido/shared";
import { AppError } from "../../lib/app-error";
import {
  findCompletedKanaRows,
  findKanaByScript,
  findKanaByScriptAndChar,
} from "./kana.repo";

export async function getKanaList(
  script: KanaScript,
  userId?: number,
): Promise<KanaListData> {
  const [items, completedRows] = await Promise.all([
    findKanaByScript(script),
    userId ? findCompletedKanaRows(userId, script) : Promise.resolve([]),
  ]);

  return {
    script,
    completedRows,
    items,
  };
}

export async function getKanaDetail(
  script: KanaScript,
  char: string,
): Promise<KanaDetailData> {
  const detail = await findKanaByScriptAndChar(script, char);
  if (!detail) {
    throw AppError.notFound(
      `Karakter '${char}' untuk aksara '${script}' tidak ditemukan.`,
    );
  }
  return detail;
}
