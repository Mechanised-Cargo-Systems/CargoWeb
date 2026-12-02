import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The bold / italic / list / heading / undo button shared by the three TipTap
 * toolbars (brief editor, advisory editor, message composer). Previously three
 * near-identical copies; one component keeps them in sync. `size` preserves the
 * two sizes already in use: `md` on the full editors, `sm` on the compact
 * message composer.
 */
export function EditorToolbarButton({
  children,
  onClick,
  active,
  disabled,
  size = "md",
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex min-w-7 cursor-pointer items-center justify-center font-bold leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "rounded-[6px] px-1.5 py-1 text-[11.5px]" : "rounded-[8px] px-2 py-1 text-[12px]",
        active ? "bg-red text-white" : "text-ink hover:bg-sunk hover:text-redink",
      )}
    >
      {children}
    </button>
  );
}
