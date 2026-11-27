import { errorOutcome, freshOutcome, type FetchOutcome } from "./types";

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
  const perCountry = await Promise.all(
    COUNTRIES.map(async (c) => {
      try {
        const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${c.code}`, {
          signal: AbortSignal.timeout(5_000),
          // Holiday calendars don't change mid-year except when a country
          // declares an extraordinary date — a daily refresh is more than
          // enough, and keeps the free API happy.
          next: { revalidate: 86_400 },
        });
        if (!res.ok) return [];
        return (await res.json()) as NagerHoliday[];
      } catch {
        return [];
      }
    }),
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
