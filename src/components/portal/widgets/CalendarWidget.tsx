import { getUpcomingHolidays, type Holiday } from "@/lib/data/holidays";
import { Widget, WidgetError } from "./Widget";

/**
 * Calendar widget — upcoming public holidays in Tanzania and its trade
 * partners. Freight operations plan around these (customs closed, border
 * posts on reduced hours), so a quick glance saves a surprise.
 */
export async function CalendarWidget() {
  const outcome = await getUpcomingHolidays(6);
  if (!outcome.ok) {
    return <WidgetError heading="Calendar" message={outcome.error} />;
  }

  return (
    <Widget heading="Calendar" eyebrow="PUBLIC HOLIDAYS · EAC + CORRIDOR" timestamp={outcome.fetchedAt}>
      <ul className="flex flex-col gap-2">
        {outcome.data.map((h) => (
          <HolidayRow key={`${h.countryCode}-${h.dateISO}-${h.name}`} h={h} />
        ))}
      </ul>
    </Widget>
  );
}

function HolidayRow({ h }: { h: Holiday }) {
  const whenLabel =
    h.daysAway === 0 ? "Today" :
    h.daysAway === 1 ? "Tomorrow" :
    h.daysAway < 7 ? `in ${h.daysAway} days` :
    `in ${Math.round(h.daysAway / 7)} wk`;

  return (
    <li className="flex items-center justify-between gap-3 border-t border-line pt-2 first:border-none first:pt-0">
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[12.5px] leading-tight font-bold text-ink">{h.localName}</span>
        <span className="text-[10.5px] leading-tight font-medium text-mute">{h.countryName} · {h.dateISO}</span>
      </div>
      <span className="shrink-0 rounded-pill bg-wash px-2 py-0.5 text-[10.5px] leading-none font-bold text-redink">
        {whenLabel}
      </span>
    </li>
  );
}
