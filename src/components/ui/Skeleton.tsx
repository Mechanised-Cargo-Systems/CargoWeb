import { cn } from "@/lib/cn";

interface SkeletonProps {
  width?: string;
  height?: string;
  className?: string;
}

export function Skeleton({ width = "100%", height = "14px", className }: SkeletonProps) {
  return <span className={cn("block rounded-lg bg-sunk", className)} style={{ width, height }} aria-hidden="true" />;
}
