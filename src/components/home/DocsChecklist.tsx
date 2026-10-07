import { SectionHeader } from "@/components/ui/SectionHeader";
import { DocumentChecklistPanel } from "@/components/resources/DocumentChecklistPanel";
import type { DocumentsResult } from "@/lib/documents";

interface DocsChecklistProps {
  initialResult?: DocumentsResult;
}

export function DocsChecklist({ initialResult }: DocsChecklistProps) {
  return (
    <section id="documents" className="scroll-mt-25 px-6 pt-10 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-10 sm:pb-20">
      <div className="mx-auto max-w-content">
        <SectionHeader eyebrow="DOCUMENT CHECKLIST" title="What paperwork do I actually need?" size="sm">
          <p className="max-w-[560px] text-[15px] leading-normal font-normal text-mute">
            Select your shipment and we&apos;ll list exactly what&apos;s required — and what&apos;s conditional —
            before it reaches customs.
          </p>
        </SectionHeader>

        <DocumentChecklistPanel initialResult={initialResult} />
      </div>
    </section>
  );
}
