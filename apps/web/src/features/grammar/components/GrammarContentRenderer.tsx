import type { GrammarContentBlock } from "@samido/shared";
import { Eye, EyeOff } from "lucide-react";
import * as React from "react";

import { AudioButton } from "../../../components/japanese/AudioButton";
import { FuriganaText } from "../../../components/japanese/FuriganaText";
import { SentenceDiagram } from "../../../components/japanese/SentenceDiagram";
import { Badge } from "../../../components/ui/badge";
import { stripFuriganaForSpeech } from "../../../lib/furigana";
import { cn } from "../../../lib/utils";
import { useToggleReadingPreferences } from "../api/grammar.api";

export function ReadingPreferenceControls() {
  const { showFurigana, showRomaji, toggleFurigana, toggleRomaji } =
    useToggleReadingPreferences();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void toggleFurigana()}
        aria-pressed={showFurigana}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors",
          showFurigana
            ? "border-shu bg-kinari font-semibold text-shu"
            : "border-hai bg-washi text-nezumi hover:border-sumi hover:text-sumi",
        )}
      >
        {showFurigana ? (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>Furigana: {showFurigana ? "Aktif" : "Mati"}</span>
      </button>

      <button
        type="button"
        onClick={() => void toggleRomaji()}
        aria-pressed={showRomaji}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors",
          showRomaji
            ? "border-shu bg-kinari font-semibold text-shu"
            : "border-hai bg-washi text-nezumi hover:border-sumi hover:text-sumi",
        )}
      >
        {showRomaji ? (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>Romaji: {showRomaji ? "Aktif" : "Mati"}</span>
      </button>
    </div>
  );
}

function renderInlineMarkdown(md: string): React.ReactNode {
  const parts = md.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-sumi">
          {renderInlineMarkdown(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded-[2px] border border-hai bg-washi px-1 py-0.5 font-serif text-[0.92em] text-sumi"
        >
          <FuriganaText text={part.slice(1, -1)} />
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic text-sumi">
          {renderInlineMarkdown(part.slice(1, -1))}
        </em>
      );
    }
    return <FuriganaText key={idx} text={part} />;
  });
}

export function GrammarContentBlockRenderer({
  block,
}: {
  block: GrammarContentBlock;
}) {
  if (block.type === "text") {
    return (
      <p className="text-sm leading-relaxed text-sumi/90">
        {renderInlineMarkdown(block.md)}
      </p>
    );
  }

  if (block.type === "pattern") {
    return (
      <div className="min-w-0 break-words rounded-[4px] border-l-4 border-shu bg-washi px-4 py-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-shu">
          Rumus Pola Kalimat
        </span>
        <p className="mt-0.5 font-serif text-base font-bold text-sumi">
          <FuriganaText text={block.value} />
        </p>
      </div>
    );
  }

  if (block.type === "example") {
    return (
      <SentenceDiagram
        jp={block.jp}
        romaji={block.romaji}
        id={block.id}
      />
    );
  }

  if (block.type === "comparison") {
    return (
      <div className="min-w-0 overflow-hidden rounded-[6px] border border-hai bg-washi">
        <div className="border-b border-hai bg-kinari px-4 py-2.5">
          <h4 className="font-serif text-sm font-bold text-sumi">
            {block.title}
          </h4>
        </div>
        <div className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="bg-kinari/60 px-4 py-2 text-xs font-bold text-shu">
            {block.leftLabel}
          </div>
          <div className="bg-kinari/60 px-4 py-2 text-xs font-bold text-matcha">
            {block.rightLabel}
          </div>
        </div>
        <div className="divide-y divide-hai">
          {block.rows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2 sm:divide-x sm:divide-y-0"
            >
              <div className="px-4 py-3 text-xs text-sumi">
                <FuriganaText text={row.left} />
              </div>
              <div className="px-4 py-3 text-xs text-sumi">
                <FuriganaText text={row.right} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "conjugation-table") {
    const isAdjective = block.group.toLowerCase().includes("kata sifat");
    const entries: Array<{ label: string; jpLabel: string; value?: string }> = [
      { label: "Bentuk Kamus", jpLabel: "辞書形", value: block.forms.dictionary },
      {
        label: "Sopan Positif",
        jpLabel: isAdjective ? "～です" : "～ます",
        value: block.forms.masu,
      },
      {
        label: "Sopan Negatif",
        jpLabel: isAdjective ? "否定" : "～ません",
        value: block.forms.masen,
      },
      {
        label: "Lampau Positif",
        jpLabel: isAdjective ? "過去" : "～ました",
        value: block.forms.mashita,
      },
      {
        label: "Lampau Negatif",
        jpLabel: isAdjective ? "過去否定" : "～ませんでした",
        value: block.forms.masendeshita,
      },
      {
        label: "Bentuk Sambung",
        jpLabel: isAdjective ? "～くて / ～で" : "～て",
        value: block.forms.te,
      },
      {
        label: "Lampau Biasa",
        jpLabel: isAdjective ? "普通形過去" : "～た",
        value: block.forms.ta,
      },
    ].filter((e) => Boolean(e.value));

    return (
      <div className="min-w-0 overflow-hidden rounded-[6px] border border-hai bg-washi">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hai bg-kinari px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-lg font-bold text-sumi">
              <FuriganaText text={block.word} />
            </span>
            <span className="text-xs text-nezumi">({block.meaning_id})</span>
          </div>
          <Badge variant="kincha">{block.group}</Badge>
        </div>

        <div className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2">
          {entries.map((entry) => (
            <div
              key={entry.label}
              className="flex items-center justify-between gap-2 px-4 py-2.5"
            >
              <div>
                <span className="block text-[11px] text-nezumi">
                  {entry.label} (<span lang="ja">{entry.jpLabel}</span>)
                </span>
                <span className="font-serif text-base font-medium text-sumi">
                  <FuriganaText text={entry.value ?? ""} />
                </span>
              </div>
              {entry.value ? (
                <AudioButton
                  text={stripFuriganaForSpeech(entry.value)}
                  size="sm"
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
