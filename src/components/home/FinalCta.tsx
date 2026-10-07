import { CtaBanner } from "@/components/ui/CtaBanner";
import { company } from "@/content/site";

export function FinalCta() {
  return (
    <section className="px-6 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-0 sm:pb-20">
      <div className="mx-auto max-w-content">
        <CtaBanner
          title="Ready to move your cargo?"
          body="Get an instant estimate, see exactly what paperwork you'll need, or go straight to our team — whichever gets you moving fastest."
          actions={[
            { label: "Get an estimate ↑", href: "#quote" },
            { label: "Email our team →", href: `mailto:${company.email}` },
          ]}
        />
      </div>
    </section>
  );
}
