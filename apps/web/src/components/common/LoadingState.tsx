export interface LoadingStateProps {
  label?: string;
}

export function LoadingState({
  label = "Menyiapkan lembar latihan...",
}: LoadingStateProps) {
  return (
    <div
      className="flex min-h-[280px] w-full flex-col items-center justify-center gap-3 rounded-[6px] border border-hai bg-kinari p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-hai bg-washi font-serif-jp text-2xl text-shu"
        lang="ja"
      >
        紙
      </div>
      <p className="text-sm font-medium text-nezumi">{label}</p>
    </div>
  );
}
