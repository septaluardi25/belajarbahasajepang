import { HankoStamp } from "./HankoStamp";

export interface GenkoGridProps {
  character: string;
  strokeCountLabel?: string;
  codepointLabel?: string;
  showStamp?: boolean;
  stampCharacter?: string;
}

export function GenkoGrid({
  character,
  strokeCountLabel = "Goresan: 3 Langkah",
  codepointLabel = "U+3042 [A]",
  showStamp = true,
  stampCharacter = "正",
}: GenkoGridProps) {
  return (
    <div className="genko-card">
      <div className="genko-cell">
        <svg
          className="genko-crosshair"
          strokeDasharray="4 4"
          aria-hidden="true"
        >
          <line x1="0" x2="100%" y1="50%" y2="50%" />
          <line x1="50%" x2="50%" y1="0" y2="100%" />
        </svg>
        <span className="genko-guide-num" style={{ top: 8, left: 10 }}>
          1
        </span>
        <span className="genko-guide-num" style={{ top: 8, right: 10 }}>
          2
        </span>
        <span className="genko-guide-num" style={{ bottom: 8, left: 10 }}>
          3
        </span>
        <span className="genko-char" lang="ja">
          {character}
        </span>
        {showStamp ? (
          <div style={{ position: "absolute", bottom: 12, right: 12 }}>
            <HankoStamp character={stampCharacter} />
          </div>
        ) : null}
      </div>
      <div className="genko-caption">
        <span>{strokeCountLabel}</span>
        <span>{codepointLabel}</span>
      </div>
    </div>
  );
}
