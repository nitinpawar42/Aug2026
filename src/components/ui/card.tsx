import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-3xl border border-maroon/10 bg-paper shadow-[0_20px_50px_-32px_rgba(111,29,27,0.45)]", className)}
      {...props}
    />
  );
}
