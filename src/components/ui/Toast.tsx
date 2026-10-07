"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type ToastVariant = "success" | "error";
type ToastInput = { variant: ToastVariant; message: string };
type ToastItem = ToastInput & { id: string };

const ToastContext = createContext<{ addToast: (toast: ToastInput) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback(({ variant, message }: ToastInput) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((current) => [...current, { id, variant, message }]);
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-6 left-1/2 z-100 flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2.5"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((toast) => {
          const isError = toast.variant === "error";
          return (
            <div
              key={toast.id}
              className={cn(
                "flex animate-[mcsIn_0.35s_backwards] items-center gap-3 rounded-[18px] border border-line px-4 py-3.5 text-[13.5px] leading-[1.3] font-medium text-ink shadow-[0_20px_40px_-18px_rgba(0,0,0,0.35)]",
                isError ? "bg-wash" : "bg-surface",
              )}
            >
              <span
                className={cn(
                  "size-2.5 flex-none rounded-pill",
                  isError ? "animate-[mcsPulse_1.6s_infinite] bg-red" : "bg-ink",
                )}
                aria-hidden="true"
              />
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
