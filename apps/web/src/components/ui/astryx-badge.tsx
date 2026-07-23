import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors select-none",
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary border-primary/20 hover:bg-primary/20",
        green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20",
        amber: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/20",
        destructive: "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20",
        blue: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20 hover:bg-sky-500/20",
        purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 hover:bg-purple-500/20",
        neutral: "bg-muted text-muted-foreground border-border hover:bg-accent",
        outline: "bg-transparent text-foreground border-border hover:bg-accent",
      },
      size: {
        sm: "text-[10px] px-2 py-0.5 gap-1",
        default: "text-xs px-2.5 py-0.5 gap-1.5",
        lg: "text-sm px-3 py-1 gap-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface AstryxBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
  pulse?: boolean;
  icon?: React.ReactNode;
}

export function AstryxBadge({
  className,
  variant,
  size,
  dot,
  pulse,
  icon,
  children,
  ...props
}: AstryxBadgeProps) {
  const getDotColor = () => {
    switch (variant) {
      case "green": return "bg-emerald-500";
      case "amber": return "bg-amber-500";
      case "destructive": return "bg-destructive";
      case "blue": return "bg-sky-500";
      case "purple": return "bg-purple-500";
      case "neutral": return "bg-muted-foreground";
      default: return "bg-primary";
    }
  };

  return (
    <span className={cn(badgeVariants({ variant, size, className }))} {...props}>
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          {pulse && (
            <span
              className={cn(
                "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                getDotColor()
              )}
            />
          )}
          <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", getDotColor())} />
        </span>
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
