import type { SentenceToken, SentenceTokenRole } from "@samido/shared";
import { ArrowLeftRight } from "lucide-react";
import * as React from "react";

import { stripFuriganaForSpeech } from "../../lib/furigana";
import { cn } from "../../lib/utils";
import { usePreferenceStore } from "../../stores/preference.store";
import { AudioButton } from "./AudioButton";
import { FuriganaText } from "./FuriganaText";

export interface SentenceDiagramProps {
  jp: SentenceToken[];
  romaji: string;
  id: SentenceToken[];
  className?: string;
}

const ROLE_META: Record<
  SentenceTokenRole,
  {
    shortLabel: string;
    fullLabel: string;
    underlineClass: string;
    badgeClass: string;
    activeBgClass: string;
  }
> = {
  S: {
    shortLabel: "S",
    fullLabel: "S • Subjek",
    underlineClass: "border-b-2 border-shu",
    badgeClass: "border-shu/50 bg-shu/10 text-shu",
    activeBgClass: "ring-2 ring-shu bg-shu/10",
  },
  O: {
    shortLabel: "O",
    fullLabel: "O • Objek",
    underlineClass: "border-b-2 border-matcha",
    badgeClass: "border-matcha/50 bg-matcha/10 text-matcha",
    activeBgClass: "ring-2 ring-matcha bg-matcha/10",
  },
  P: {
    shortLabel: "P",
    fullLabel: "P • Predikat",
    underlineClass: "border-b-2 border-kincha",
    badgeClass: "border-kincha bg-kincha/15 text-sumi",
    activeBgClass: "ring-2 ring-kincha bg-kincha/15",
  },
  particle: {
    shortLabel: "Partikel",
    fullLabel: "Partikel",
    underlineClass: "border-b-2 border-dashed border-nezumi",
    badgeClass: "border-hai bg-kinari text-nezumi",
    activeBgClass: "ring-1 ring-nezumi bg-kinari",
  },
  other: {
    shortLabel: "Ket.",
    fullLabel: "Keterangan",
    underlineClass: "border-b border-hai",
    badgeClass: "border-hai bg-kinari text-nezumi",
    activeBgClass: "ring-1 ring-hai bg-kinari",
  },
};

export function SentenceDiagram({
  jp,
  romaji,
  id,
  className,
}: SentenceDiagramProps) {
  const showRomaji = usePreferenceStore((s) => s.showRomaji);
  const [highlightedRole, setHighlightedRole] =
    React.useState<SentenceTokenRole | null>(null);

  const speechText = React.useMemo(
    () => jp.map((t) => stripFuriganaForSpeech(t.t)).join(""),
    [jp]
  );

  return (
    <div
      className={cn(
        "rounded-[6px] border border-hai bg-washi p-4 transition-colors sm:p-5",
        className
      )}
    >
      {/* Top Bar: Legend & Audio Button */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hai pb-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-nezumi">
            <ArrowLeftRight className="h-3.5 w-3.5 text-shu" />
            Diagram S-O-P vs S-P-O
          </span>
          <span className="text-hai">•</span>
          <span className="text-nezumi">
            Sorot atau ketuk blok untuk membandingkan posisi:
          </span>
        </div>

        <AudioButton text={speechText} label="Putar Kalimat" size="sm" />
      </div>

      {/* Row 1: Japanese Sentence (S - O - P) */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="rounded-[2px] border border-hai bg-kinari px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sumi">
            Jepang (S-O-P)
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-2.5 pt-1">
          {jp.map((token, idx) => {
            const meta = ROLE_META[token.role];
            const isHighlighted = highlightedRole === token.role;

            return (
              <button
                key={`jp-${idx}`}
                type="button"
                onMouseEnter={() => setHighlightedRole(token.role)}
                onMouseLeave={() => setHighlightedRole(null)}
                onClick={() =>
                  setHighlightedRole((prev) =>
                    prev === token.role ? null : token.role
                  )
                }
                className={cn(
                  "flex flex-col items-start rounded-[4px] border border-hai bg-kinari px-3 py-2 text-left transition-all",
                  meta.underlineClass,
                  isHighlighted && meta.activeBgClass
                )}
              >
                <span className="font-serif text-lg font-medium leading-relaxed text-sumi sm:text-xl">
                  <FuriganaText text={token.t} />
                </span>
                <span
                  className={cn(
                    "mt-1 inline-flex items-center rounded-[2px] border px-1.5 py-0.2 font-mono text-[10px] font-bold uppercase",
                    meta.badgeClass
                  )}
                >
                  {meta.fullLabel}
                </span>
              </button>
            );
          })}
        </div>

        {showRomaji ? (
          <p className="pt-1 font-mono text-xs italic text-nezumi">{romaji}</p>
        ) : null}
      </div>

      {/* Row 2: Indonesian Sentence (S - P - O) */}
      <div className="mt-4 space-y-2 border-t border-dashed border-hai pt-3">
        <div className="flex items-center gap-2">
          <span className="rounded-[2px] border border-hai bg-kinari px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-nezumi">
            Indonesia (S-P-O)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {id.map((token, idx) => {
            const meta = ROLE_META[token.role];
            const isHighlighted = highlightedRole === token.role;

            return (
              <button
                key={`id-${idx}`}
                type="button"
                onMouseEnter={() => setHighlightedRole(token.role)}
                onMouseLeave={() => setHighlightedRole(null)}
                onClick={() =>
                  setHighlightedRole((prev) =>
                    prev === token.role ? null : token.role
                  )
                }
                className={cn(
                  "inline-flex items-center gap-2 rounded-[4px] border border-hai bg-kinari px-2.5 py-1.5 text-left transition-all",
                  meta.underlineClass,
                  isHighlighted && meta.activeBgClass
                )}
              >
                <span className="text-sm font-medium text-sumi">{token.t}</span>
                <span
                  className={cn(
                    "rounded-[2px] border px-1 py-0.2 font-mono text-[10px] font-bold uppercase",
                    meta.badgeClass
                  )}
                >
                  {meta.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
