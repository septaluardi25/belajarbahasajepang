import type { ThematicGroup } from "@samido/shared";

export const THEMATIC_GROUP_TABS: Array<{
  key: "all" | ThematicGroup;
  label: string;
}> = [
  { key: "all", label: "Semua (13)" },
  { key: "waktu_kalender", label: "Waktu & Kalender" },
  { key: "angka_satuan", label: "Angka & Satuan" },
  { key: "warna_alam", label: "Warna & Alam" },
  { key: "orang_tubuh", label: "Orang & Tubuh" },
  { key: "arah_ungkapan", label: "Arah & Ungkapan" },
];

export const THEMATIC_GROUP_LABELS: Record<ThematicGroup, string> = {
  waktu_kalender: "Waktu & Kalender",
  angka_satuan: "Angka & Satuan",
  warna_alam: "Warna & Alam",
  orang_tubuh: "Orang & Tubuh",
  arah_ungkapan: "Arah & Ungkapan",
};
