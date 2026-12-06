import { Volume2 } from "lucide-react";
import * as React from "react";

import { speakJapanese, useJapaneseVoiceAvailable } from "../../lib/tts";
import { cn } from "../../lib/utils";

export interface AudioButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  text: string;
  label?: string;
  size?: "sm" | "md" | "lg";
}

export function AudioButton({
  text,
  label,
  size = "md",
  className,
  ...props
}: AudioButtonProps) {
  const available = useJapaneseVoiceAvailable();
  const [playing, setPlaying] = React.useState(false);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!available) {
    return null;
  }

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setPlaying(true);
    speakJapanese(text);
    timerRef.current = window.setTimeout(() => {
      setPlaying(false);
      timerRef.current = null;
    }, 650);
  };

  const sizeClasses = {
    sm: "h-7 px-2 text-xs gap-1",
    md: "h-9 px-3 text-xs gap-1.5",
    lg: "h-10 px-4 text-sm gap-2",
  }[size];

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label ?? `Dengarkan pelafalan ${text}`}
      title={label ?? `Dengarkan pelafalan ${text}`}
      className={cn(
        "inline-flex items-center justify-center rounded-[4px] border border-hai bg-washi font-medium text-sumi transition-colors hover:border-shu hover:text-shu focus-visible:outline-2 focus-visible:outline-shu",
        playing && "border-shu bg-shu/10 text-shu",
        sizeClasses,
        className
      )}
      {...props}
    >
      <Volume2 className={cn("shrink-0", size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
      {label ? <span>{label}</span> : null}
    </button>
  );
}
