import { formatShortDate } from "@/lib/formatDate";
import type { Container } from "@/types/Shipment";

export function RouteStepper({ containers }: { containers: Container[] }) {
  const events = [...(containers[0]?.events ?? [])].sort((a, b) => {
    if (!a.date || !b.date) return 0;
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  if (events.length === 0) return null;

  return (
    <div className="flex flex-col rounded-card border border-line bg-surface px-[22px] py-[18px]">
      <span className="mb-4 text-[17px] leading-none font-extrabold">Route</span>
      <div className="flex flex-col">
        {events.map((event, index) => (
          <div key={index} className="grid grid-cols-[22px_1fr_auto] gap-3 pb-5 last:pb-0">
            <div className="flex flex-col items-center">
              <span className="box-border size-3.5 flex-none rounded-pill border-2 border-red bg-bg data-[filled=true]:bg-red" data-filled={Boolean(event.isActual)} />
              {index < events.length - 1 && <span className="mt-1 w-0 flex-1 border-l-2 border-line" />}
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm leading-[1.3] font-bold">{event.location?.name ?? event.description ?? "—"}</span>
              <span className="text-xs leading-[1.3] font-normal text-mute">{event.description ?? event.status ?? ""}</span>
            </div>
            <span className="font-mono text-xs leading-[1.3] font-medium whitespace-nowrap text-mute">{event.date ? formatShortDate(event.date) : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
