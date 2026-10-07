import { ServiceCard } from "@/components/solutions/ServiceCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getPosts } from "@/lib/utils";

export function SolutionsTeaser() {
  const services = getPosts(["src", "content", "services"]).sort(
    (a, b) => new Date(b.metadata.publishedAt).getTime() - new Date(a.metadata.publishedAt).getTime(),
  );

  return (
    <section id="solutions-teaser" className="px-6 pt-10 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-10 sm:pb-20">
      <div className="mx-auto max-w-content">
        <SectionHeader eyebrow="SOLUTIONS" title="What we move, and how." />
        <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
          {services.map((service, index) => (
            <ServiceCard
              key={service.slug}
              slug={service.slug}
              number={String(index + 1).padStart(2, "0")}
              title={service.metadata.title}
              summary={service.metadata.summary}
              tag={service.metadata.tag}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
