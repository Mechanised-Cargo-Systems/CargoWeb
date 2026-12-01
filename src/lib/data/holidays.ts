import { errorOutcome, freshOutcome, type FetchOutcome } from "./types";
import { fetchJsonCached } from "./fetchJson";

/**
 * Public holidays for Tanzania and its regional trade partners. Nager.Date
 * is free, no key, maintained community dataset. We fetch for this year
 * + next year so the widget always has at least a few upcoming entries
 * even in late December.
 *
 * Why these countries: TZ is the base; KE/UG/RW/BI are EAC neighbours
 * cargo crosses into regularly; ZM/MW/DRC sit on the Southern Corridor.
 */

const COUNTRIES = [
  { code: "TZ", name: "Tanzania" },
  { code: "KE", name: "Kenya" },
  { code: "UG", name: "Uganda" },
  { code: "RW", name: "Rwanda" },
  { code: "BI", name: "Burundi" },
  { code: "ZM", name: "Zambia" },
  { code: "MW", name: "Malawi" },
] as const;

export interface Holiday {
  dateISO: string;
  localName: string;
  name: string;
  countryCode: string;
  countryName: string;
  /** How many days from today (0 = today, negative = past — we filter out). */
  daysAway: number;
}

interface NagerHoliday {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
  global?: boolean;
}

async function fetchYear(year: number): Promise<NagerHoliday[]> {
  // Holiday calendars don't change mid-year except for extraordinary dates — a
  // daily cache is plenty and keeps the free API happy. Each country response is
  // cached independently, so after warmup these are served from Next's fetch
  // cache rather than re-hitting the API.
  const perCountry = await Promise.all(
    COUNTRIES.map(
      async (c) =>
        (await fetchJsonCached<NagerHoliday[]>(
          `https://date.nager.at/api/v3/PublicHolidays/${year}/${c.code}`,
          { revalidate: 86_400 },
        )) ?? [],
    ),
  );
  return perCountry.flat();
}

export async function getUpcomingHolidays(limit = 6): Promise<FetchOutcome<Holiday[]>> {
  // Dates relative to Africa/Dar_es_Salaam — most users and ops are there.
  const now = new Date();
  const thisYear = now.getUTCFullYear();
  const [thisYears, nextYears] = await Promise.all([fetchYear(thisYear), fetchYear(thisYear + 1)]);

  if (thisYears.length === 0 && nextYears.length === 0) {
    return errorOutcome("Couldn't reach the holidays source.");
  }

  const nameByCode = new Map<string, string>(COUNTRIES.map((c) => [c.code, c.name]));
  const dayMs = 86_400_000;
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const upcoming: Holiday[] = [...thisYears, ...nextYears]
    .map((h) => {
      const [y, m, d] = h.date.split("-").map(Number);
      const dateMs = Date.UTC(y, m - 1, d);
      return {
        dateISO: h.date,
        localName: h.localName,
        name: h.name,
        countryCode: h.countryCode,
        countryName: nameByCode.get(h.countryCode) ?? h.countryCode,
        daysAway: Math.round((dateMs - todayMs) / dayMs),
      } satisfies Holiday;
    })
    .filter((h) => h.daysAway >= 0)
    .sort((a, b) => a.daysAway - b.daysAway)
    .slice(0, limit);

  return freshOutcome(upcoming);
}
