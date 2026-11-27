import { getWeather } from "@/lib/data/weather";
import { Widget, WidgetError } from "./Widget";

/**
 * Weather widget — Dar headline + three corridor waypoints. Useful enough
 * that a stranger checking "is it raining in Mbeya today?" before planning
 * a southern-corridor truck is a plausible repeat-visit reason.
 */
export async function WeatherWidget() {
  const outcome = await getWeather();
  if (!outcome.ok) {
    return <WidgetError heading="Weather" message={outcome.error} />;
  }

  const [lead, ...rest] = outcome.data;

  return (
    <Widget heading="Weather" eyebrow="CORRIDOR" timestamp={outcome.fetchedAt}>
      <div className="flex flex-col gap-1">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">{lead.name.toUpperCase()}</span>
        <div className="flex items-baseline gap-2">
          <span className="text-[length:clamp(28px,4vw,34px)] leading-none font-black tracking-[-0.025em] text-ink">
            {lead.temperature}°
          </span>
          <span className="text-[13px] leading-none font-extrabold text-redink">{lead.conditionLabel}</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
        {rest.map((point) => (
          <div key={point.name} className="flex flex-col gap-0.5">
            <span className="text-[10px] leading-none font-semibold text-mute">{point.name}</span>
            <span className="text-[12.5px] leading-tight font-bold text-ink">{point.temperature}°</span>
            <span className="text-[10.5px] leading-tight font-medium text-mute">{point.conditionLabel}</span>
          </div>
        ))}
      </div>
    </Widget>
  );
}
