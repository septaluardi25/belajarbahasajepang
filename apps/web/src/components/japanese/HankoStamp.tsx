import type { ReactNode } from "react";

export interface HankoStampProps {
  character?: string;
  title?: string;
  className?: string;
  children?: ReactNode;
}

export function HankoStamp({
  character = "正",
  title = "Stempel Verifikasi Samido",
  className = "",
}: HankoStampProps) {
  return (
    <div
      className={`hanko-stamp ${className}`.trim()}
      title={title}
      aria-label={title}
      lang="ja"
    >
      <span>{character}</span>
    </div>
  );
}
