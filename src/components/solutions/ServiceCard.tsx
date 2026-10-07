import Link from "next/link";
import { Tag } from "@/components/ui/Tag";
import { ArrowUpRightIcon } from "@/components/icons";

interface ServiceCardProps {
  slug: string;
  number: string;
  title: string;
  summary: string;
  tag?: string;
}

export function ServiceCard({ slug, number, title, summary, tag }: ServiceCardProps) {
  return (
    <Link href={`/solutions/${slug}`} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface text-inherit no-underline transition-[transform,translate,scale,rotate,border-color,box-shadow] duration-250 ease-lift hover:-translate-y-1 hover:border-red hover:shadow-[0_24px_40px_-22px_rgba(200,35,26,0.55)]">
      <div className="flex h-[190px] items-end bg-[repeating-linear-gradient(135deg,var(--sunk)_0_12px,var(--hair)_12px_13px)] p-3">
        <span className="font-mono text-[11px] leading-none font-medium text-mute">PHOTO · grayscale</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-6 py-[22px]">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs leading-none font-semibold text-redink">{number}</span>
          {tag && (
            <Tag variant="archived" size="sm">
              {tag}
            </Tag>
          )}
        </div>
        <span className="text-[22px] leading-[1.15] font-extrabold">{title}</span>
        <p className="flex-1 text-sm leading-[1.55] font-normal text-mute">{summary}</p>
        <span className="mt-1 inline-flex items-center gap-1.5 text-[13px] leading-none font-bold text-redink">
          Read more
          <ArrowUpRightIcon size={14} />
        </span>
      </div>
    </Link>
  );
}
