import { cn } from "@/lib/cn";

interface SegmentedTabsProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  "aria-label": string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ...props
}: SegmentedTabsProps<T>) {
  return (
    <div className="inline-flex gap-[3px] rounded-2xl bg-sunk p-1" role="tablist" {...props}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          className={cn(
            "cursor-pointer rounded-xl px-[18px] py-2 text-[13px] leading-none font-bold transition-[background,color] duration-200 ease-lift",
            option.value === value ? "bg-surface text-redink" : "text-mute",
          )}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
