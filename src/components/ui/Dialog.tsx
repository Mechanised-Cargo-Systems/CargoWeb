"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./IconButton";
import { CloseIcon } from "../icons";
import { cn } from "@/lib/cn";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** "m" (default) fits text/confirmation content; "l" widens for media. */
  size?: "m" | "l";
}

const SIZES = {
  m: "w-[min(100%,480px)]",
  l: "w-[min(96vw,960px)]",
};

export function Dialog({ open, onClose, title, children, size = "m" }: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-200 flex animate-[mcsIn_0.2s_backwards] items-center justify-center bg-[rgba(10,10,9,0.5)] p-5" onClick={onClose}>
      <div
        ref={dialogRef}
        className={cn(
          "relative max-h-[85vh] overflow-auto rounded-card border border-line bg-surface shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45)]",
          SIZES[size],
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <IconButton
          aria-label="Close dialog"
          variant="outline"
          size="s"
          className="absolute top-3 right-3 z-1"
          onClick={onClose}
        >
          <CloseIcon size={16} />
        </IconButton>
        <h2 id="dialog-title" className="pt-5 pr-14 pb-1.5 pl-[22px] text-lg leading-[1.3] font-extrabold text-ink">
          {title}
        </h2>
        <div className="flex flex-col gap-4 px-[22px] pb-[22px] text-sm leading-[1.55] font-normal text-mute">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
