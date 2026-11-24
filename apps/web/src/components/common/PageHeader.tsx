import type { ReactNode } from "react";
import { Badge } from "../ui/badge";

export interface PageHeaderProps {
  chapterBadge?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({
  chapterBadge = "第 1 課",
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 border-b border-hai pb-6 md:flex-row md:items-end">
      <div>
        <div className="mb-2 flex items-center gap-3">
          {chapterBadge ? (
            <Badge variant="shu" className="font-serif-jp text-sm" lang="ja">
              {chapterBadge}
            </Badge>
          ) : null}
          {eyebrow ? (
            <span className="text-xs font-medium uppercase tracking-widest text-nezumi">
              {eyebrow}
            </span>
          ) : null}
        </div>
        <h1 className="font-serif-jp text-3xl font-semibold tracking-tight text-sumi md:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-base text-nezumi">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
    </div>
  );
}
