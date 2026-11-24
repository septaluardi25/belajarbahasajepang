import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex min-h-[44px] w-full rounded-[4px] border border-hai bg-kinari px-3.5 py-2 text-base text-sumi placeholder:text-nezumi/65 focus-visible:border-sumi focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-shu focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
