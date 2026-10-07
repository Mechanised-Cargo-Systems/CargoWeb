import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface InputGroupProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  id: string;
  action: ReactNode;
  mono?: boolean;
  error?: string;
  suffix?: ReactNode;
}

export function InputGroup({ id, action, mono, error, suffix, className, ...props }: InputGroupProps) {
  const fieldClasses = cn(
    "min-w-0 flex-1 px-3 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:outline-none",
    mono && "font-mono",
  );
  return (
    <div className={className}>
      <div
        className={cn(
          "flex items-center gap-2 rounded-input border bg-sunk p-2 transition-[border-color,box-shadow] duration-200 ease-lift focus-within:border-red focus-within:shadow-[0_0_0_4px_var(--wash2)] focus-within:outline-none",
          error ? "border-red" : "border-line",
        )}
      >
        <input id={id} className={fieldClasses} {...props} />
        {suffix}
        {action}
      </div>
      {error && (
        <p className="mt-2 rounded-[14px] bg-wash px-4 py-[11px] text-[13px] leading-[1.3] font-semibold text-redink" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
