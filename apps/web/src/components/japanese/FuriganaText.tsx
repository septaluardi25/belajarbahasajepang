import * as React from "react";

import { parseFurigana } from "../../lib/furigana";
import { cn } from "../../lib/utils";
import { usePreferenceStore } from "../../stores/preference.store";

export interface FuriganaTextProps {
  text: string;
  showFuriganaOverride?: boolean;
  className?: string;
}

export function FuriganaText({
  text,
  showFuriganaOverride,
  className,
}: FuriganaTextProps) {
  const storeShowFurigana = usePreferenceStore((s) => s.showFurigana);
  const showFurigana = showFuriganaOverride ?? storeShowFurigana;

  const segments = React.useMemo(() => parseFurigana(text), [text]);

  return (
    <span lang="ja" className={cn("inline", className)}>
      {segments.map((seg, idx) => {
        if (seg.type === "plain") {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        }
        if (!showFurigana) {
          return <React.Fragment key={idx}>{seg.base}</React.Fragment>;
        }
        return (
          <ruby key={idx} lang="ja" className="mx-[1px] ruby-position-over">
            {seg.base}
            <rt className="select-none font-sans text-[0.62em] font-normal tracking-normal text-nezumi">
              {seg.reading}
            </rt>
          </ruby>
        );
      })}
    </span>
  );
}
