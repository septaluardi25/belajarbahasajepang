import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import * as React from "react";

import { Button } from "../ui/button";

interface ParsedStroke {
  id: string;
  d: string;
}

interface ParsedNumber {
  text: string;
  transform: string;
}

export interface KanjiStrokeViewerProps {
  kanjivgFile: string;
  character: string;
  strokeCount: number;
}

function parseKanjiVgSvg(svgText: string): {
  strokes: ParsedStroke[];
  numbers: ParsedNumber[];
} {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");

  const pathElements = Array.from(doc.querySelectorAll("path[d]"));
  const strokes: ParsedStroke[] = pathElements.map((el, idx) => ({
    id: el.getAttribute("id") ?? `stroke-${idx + 1}`,
    d: el.getAttribute("d") ?? "",
  }));

  const textElements = Array.from(doc.querySelectorAll("text"));
  const numbers: ParsedNumber[] = textElements.map((el) => ({
    text: (el.textContent ?? "").trim(),
    transform: el.getAttribute("transform") ?? "",
  }));

  return { strokes, numbers };
}

export function KanjiStrokeViewer({
  kanjivgFile,
  character,
  strokeCount,
}: KanjiStrokeViewerProps) {
  const [svgState, setSvgState] = React.useState<{
    file: string;
    strokes: ParsedStroke[];
    numbers: ParsedNumber[];
    error: boolean;
  }>({
    file: "",
    strokes: [],
    numbers: [],
    error: false,
  });

  const isCurrentFileLoaded = svgState.file === kanjivgFile;
  const strokes = React.useMemo(
    () => (isCurrentFileLoaded ? svgState.strokes : []),
    [isCurrentFileLoaded, svgState.strokes]
  );
  const numbers = isCurrentFileLoaded ? svgState.numbers : [];
  const loadError = isCurrentFileLoaded ? svgState.error : false;

  // visibleCount = number of strokes currently drawn (0..strokes.length)
  const [visibleCount, setVisibleCount] = React.useState<number>(strokeCount);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [showNumbers, setShowNumbers] = React.useState<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    React.useState<boolean>(() =>
      typeof window !== "undefined"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false
    );

  // Measure path lengths after SVG renders so stroke-dasharray animation is exact
  const pathRefs = React.useRef<Array<SVGPathElement | null>>([]);
  const [pathLengths, setPathLengths] = React.useState<number[]>([]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    mq.addEventListener?.("change", listener);
    return () => mq.removeEventListener?.("change", listener);
  }, []);

  React.useEffect(() => {
    let active = true;

    fetch(`/kanjivg/${kanjivgFile}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load SVG");
        return res.text();
      })
      .then((svgText) => {
        if (!active) return;
        const parsed = parseKanjiVgSvg(svgText);
        setSvgState({
          file: kanjivgFile,
          strokes: parsed.strokes,
          numbers: parsed.numbers,
          error: false,
        });
        setVisibleCount(parsed.strokes.length);
        setIsPlaying(false);
      })
      .catch(() => {
        if (!active) return;
        setSvgState({
          file: kanjivgFile,
          strokes: [],
          numbers: [],
          error: true,
        });
        setIsPlaying(false);
      });

    return () => {
      active = false;
    };
  }, [kanjivgFile]);

  React.useLayoutEffect(() => {
    pathRefs.current.length = strokes.length;
    if (strokes.length === 0) return;
    const measured = strokes.map((_, i) => {
      const el = pathRefs.current[i];
      try {
        return el ? Math.ceil(el.getTotalLength()) : 200;
      } catch {
        return 200;
      }
    });
    setPathLengths(measured);
  }, [strokes]);

  // Stop playback cleanly outside state updater once final stroke is reached (DEP-02)
  React.useEffect(() => {
    if (isPlaying && strokes.length > 0 && visibleCount >= strokes.length) {
      const finishTimer = window.setTimeout(() => {
        setIsPlaying(false);
      }, prefersReducedMotion ? 200 : 600);
      return () => window.clearTimeout(finishTimer);
    }
  }, [isPlaying, strokes.length, visibleCount, prefersReducedMotion]);

  // Playback interval advancing 1 stroke at a time
  React.useEffect(() => {
    if (!isPlaying || strokes.length === 0 || visibleCount >= strokes.length) {
      return;
    }

    const intervalMs = prefersReducedMotion ? 450 : 750;
    const timer = window.setInterval(() => {
      setVisibleCount((prev) => Math.min(prev + 1, strokes.length));
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, strokes.length, visibleCount, prefersReducedMotion]);

  const handlePlay = () => {
    if (strokes.length === 0) return;
    if (visibleCount === 0 || visibleCount >= strokes.length) {
      setVisibleCount(1);
    }
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleStep = () => {
    setIsPlaying(false);
    setVisibleCount((prev) =>
      prev >= strokes.length ? 1 : prev + 1
    );
  };

  const handleReset = () => {
    setIsPlaying(false);
    setVisibleCount(0);
  };

  const totalStrokes = strokes.length || strokeCount;

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Genko Yoshi Square Frame */}
      <div className="relative h-56 w-56 rounded-[6px] border-2 border-sumi bg-kinari p-3 shadow-paper sm:h-64 sm:w-64">
        {/* Quadrant Dashed Crosshair */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line
            x1="0"
            y1="50%"
            x2="100%"
            y2="50%"
            stroke="var(--hai)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <line
            x1="50%"
            y1="0"
            x2="50%"
            y2="100%"
            stroke="var(--hai)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        </svg>

        {loadError ? (
          <div className="flex h-full w-full items-center justify-center">
            <span lang="ja" className="font-serif text-[132px] leading-none text-sumi">
              {character}
            </span>
          </div>
        ) : (
          <svg
            viewBox="0 0 109 109"
            className="relative z-10 h-full w-full"
            role="img"
            aria-label={`Animasi urutan goresan Kanji ${character} (${totalStrokes} goresan)`}
          >
            {/* Background faint guide paths */}
            <g
              fill="none"
              stroke="var(--hai)"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {strokes.map((s) => (
                <path key={`guide-${s.id}`} d={s.d} />
              ))}
            </g>

            {/* Foreground animated strokes */}
            <g
              fill="none"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {strokes.map((s, idx) => {
                const len = pathLengths[idx] ?? 220;
                const isDrawn = idx < visibleCount;
                const isCurrent = idx === visibleCount - 1 && isPlaying;

                return (
                  <path
                    key={`draw-${s.id}`}
                    ref={(el) => {
                      pathRefs.current[idx] = el;
                    }}
                    d={s.d}
                    stroke={isCurrent ? "var(--shu)" : "var(--sumi)"}
                    strokeDasharray={len}
                    strokeDashoffset={isDrawn ? 0 : len}
                    style={{
                      transition: prefersReducedMotion
                        ? "none"
                        : isDrawn
                          ? "stroke-dashoffset 0.55s ease-out, stroke 0.25s ease"
                          : "none",
                    }}
                  />
                );
              })}
            </g>

            {/* Stroke order numbers */}
            {showNumbers ? (
              <g
                fontSize="7.5"
                fontFamily="monospace"
                fontWeight="700"
                fill="var(--shu)"
              >
                {numbers.map((n, idx) => {
                  const isVisible = idx < visibleCount || visibleCount === 0;
                  return (
                    <text
                      key={`num-${idx}`}
                      transform={n.transform}
                      opacity={isVisible ? 0.95 : 0.35}
                    >
                      {n.text}
                    </text>
                  );
                })}
              </g>
            ) : null}
          </svg>
        )}

        <span className="absolute bottom-2 right-2.5 z-20 rounded-[2px] border border-hai bg-washi px-1.5 py-0.5 font-mono text-[10px] font-bold text-nezumi">
          {visibleCount} / {totalStrokes} Goresan
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {isPlaying ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handlePause}
            className="gap-1.5"
          >
            <Pause className="h-3.5 w-3.5" />
            <span>Jeda</span>
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={handlePlay}
            className="gap-1.5"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Putar</span>
          </Button>
        )}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleStep}
          className="gap-1.5"
        >
          <StepForward className="h-3.5 w-3.5" />
          <span>Maju 1 Goresan</span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleReset}
          className="gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Ulang</span>
        </Button>

        <button
          type="button"
          onClick={() => setShowNumbers((v) => !v)}
          className="rounded-[4px] border border-hai bg-washi px-2.5 py-1.5 text-xs font-medium text-nezumi hover:border-sumi hover:text-sumi"
        >
          Nomor: {showNumbers ? "Tampil" : "Sembunyi"}
        </button>
      </div>
    </div>
  );
}
