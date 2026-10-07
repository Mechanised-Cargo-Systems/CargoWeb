import { cn } from "@/lib/cn";
import { AnimatedField } from "./AnimatedField";

interface CtaAction {
  label: string;
  href: string;
  external?: boolean;
}

interface CtaBannerProps {
  title: string;
  body: string;
  actions: CtaAction[];
  className?: string;
}

const ACTION =
  "rounded-[14px] bg-black/22 px-[18px] py-3 text-[13px] leading-none font-bold text-white no-underline transition-[background,transform,translate,scale,rotate] duration-200 ease-[ease] hover:-translate-y-0.5 hover:bg-black/32";

export function CtaBanner({ title, body, actions, className }: CtaBannerProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-start gap-2.5 overflow-hidden rounded-panel bg-red p-[clamp(28px,5vw,40px)] text-white",
        className,
      )}
    >
      <AnimatedField tone="onRed" />
      <span className="relative z-1 text-[length:clamp(20px,3vw,26px)] leading-[1.2] font-extrabold">{title}</span>
      <span className="relative z-1 max-w-[520px] text-[15px] leading-normal font-normal opacity-92">{body}</span>
      <div className="relative z-1 mt-2.5 flex flex-wrap gap-2.5">
        {actions.map((action) =>
          action.external ? (
            <a key={action.href} href={action.href} className={ACTION} target="_blank" rel="noopener noreferrer">
              {action.label}
            </a>
          ) : (
            <a key={action.href} href={action.href} className={ACTION}>
              {action.label}
            </a>
          ),
        )}
      </div>
    </div>
  );
}
