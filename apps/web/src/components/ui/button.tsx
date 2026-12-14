import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[4px] font-medium text-sm transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-shu focus-visible:outline-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-sumi text-washi border border-sumi hover:opacity-90 active:translate-y-[1px]",
        secondary:
          "bg-transparent text-sumi border border-sumi hover:bg-surface-container-high active:translate-y-[1px]",
        outline:
          "bg-kinari text-sumi border border-hai hover:border-sumi hover:bg-surface-container",
        ghost:
          "bg-transparent text-sumi hover:bg-surface-container-high",
        link:
          "bg-transparent text-sumi underline decoration-shu underline-offset-6 hover:text-shu p-0 h-auto",
        destructive:
          "bg-benicha text-washi border border-benicha hover:opacity-90",
      },
      size: {
        default: "min-h-[44px] px-5 py-2",
        sm: "min-h-[36px] px-3 py-1.5 text-xs",
        lg: "min-h-[48px] px-6 py-2.5 text-base",
        icon: "h-[40px] w-[40px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
