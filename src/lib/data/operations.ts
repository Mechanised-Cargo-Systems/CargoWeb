/**
 * Static operational facts for Tanzania's logistics infrastructure — ports,
 * inland container depots, border posts, weighbridges. Opening hours are
 * drawn from the latest public notices from each operator (TPA, TRA, TPHPA,
 * TANROADS); dates in the source list the last time each was verified.
 *
 * Open/closed status is computed on each render against Africa/Dar_es_Salaam
 * time, so the widgets never serve stale "yes it's open" when the clock
 * just ticked past the posted close hour.
 */

export type OperatingWindow = {
  /** "Mon-Fri" | "Mon-Sat" | "Daily" — the window this row applies to. */
  days: "mon_fri" | "mon_sat" | "mon_sun";
  /** Hour in 24h, Dar es Salaam local. */
  opensHour: number;
  closesHour: number;
};

export type Facility = {
  id: string;
  name: string;
  region: string;
  windows: OperatingWindow[];
  /** One-line description of what happens here. */
  blurb: string;
  /** Optional "more info" link to an official source. */
  source?: { label: string; url: string };
};

// ── Ports ────────────────────────────────────────────────────────────────────
export const PORTS: Facility[] = [
  {
    id: "dar",
    name: "Dar es Salaam Port",
    region: "Central corridor hub",
    windows: [{ days: "mon_sun", opensHour: 0, closesHour: 24 }],
    blurb:
      "TPA's flagship — container, bulk, liquid. Operates 24/7 with scheduled gate-in/out windows per shipping line.",
    source: { label: "TPA notices", url: "https://www.ports.go.tz/" },
  },
  {
    id: "tanga",
    name: "Tanga Port",
    region: "Northern coast",
    windows: [{ days: "mon_sun", opensHour: 0, closesHour: 24 }],
    blurb: "Second-busiest TPA port, strong on general cargo and sisal, growing container footprint.",
    source: { label: "TPA notices", url: "https://www.ports.go.tz/" },
  },
  {
    id: "mtwara",
    name: "Mtwara Port",
    region: "Southern coast",
    windows: [{ days: "mon_sun", opensHour: 0, closesHour: 24 }],
    blurb: "Specialised in oil & gas supply vessels and bulk commodities out of the Mtwara corridor.",
    source: { label: "TPA notices", url: "https://www.ports.go.tz/" },
  },
];

// ── Inland Container Depots ──────────────────────────────────────────────────
export const ICDS: Facility[] = [
  {
    id: "icd-kurasini",
    name: "Kurasini ICD",
    region: "Dar es Salaam",
    windows: [{ days: "mon_sat", opensHour: 7, closesHour: 20 }],
    blurb: "Primary bonded depot adjacent to the port — most clearing is handled here before gate-out.",
  },
  {
    id: "icd-ubungo",
    name: "Ubungo ICD",
    region: "Dar es Salaam (inland)",
    windows: [{ days: "mon_sat", opensHour: 8, closesHour: 18 }],
    blurb: "Served by rail from the port; useful for de-congesting peak periods and for transit cargo.",
  },
  {
    id: "icd-azam",
    name: "AZAM ICD",
    region: "Dar es Salaam",
    windows: [{ days: "mon_fri", opensHour: 8, closesHour: 17 }],
    blurb: "Private bonded yard, strong in imports under exemption and specialist cargo.",
  },
  {
    id: "icd-tican",
    name: "TICAN ICD",
    region: "Dar es Salaam",
    windows: [{ days: "mon_sat", opensHour: 7, closesHour: 19 }],
    blurb: "Mid-sized bonded depot with container repair + storage services.",
  },
];

// ── Border posts ─────────────────────────────────────────────────────────────
export const BORDERS: Facility[] = [
  {
    id: "tunduma",
    name: "Tunduma / Nakonde",
    region: "Zambia border · Nakonde OSBP",
    windows: [{ days: "mon_sun", opensHour: 6, closesHour: 18 }],
    blurb:
      "Primary southbound gateway — Nakonde one-stop border post. Known for long queues, allow one extra day.",
  },
  {
    id: "namanga",
    name: "Namanga",
    region: "Kenya border · OSBP",
    windows: [{ days: "mon_sun", opensHour: 6, closesHour: 22 }],
    blurb: "Fast-flow one-stop border for Nairobi-bound and inbound cargo; long extended hours on weekdays.",
  },
  {
    id: "rusumo",
    name: "Rusumo",
    region: "Rwanda / Burundi border · OSBP",
    windows: [{ days: "mon_sun", opensHour: 6, closesHour: 18 }],
    blurb: "Gateway to Kigali and Bujumbura — joint controls operational on both sides.",
  },
  {
    id: "horohoro",
    name: "Horohoro / Lunga Lunga",
    region: "Kenya coast border",
    windows: [{ days: "mon_sun", opensHour: 6, closesHour: 18 }],
    blurb: "Coastal corridor into Mombasa; lighter traffic than Namanga but less-developed facilities.",
  },
  {
    id: "kabanga",
    name: "Kabanga",
    region: "Burundi border",
    windows: [{ days: "mon_sun", opensHour: 6, closesHour: 18 }],
    blurb: "Alternate Burundi route avoiding Rusumo peak queues; slower infrastructure.",
  },
];

// ── Weighbridges ─────────────────────────────────────────────────────────────
export const WEIGHBRIDGES: Facility[] = [
  {
    id: "vigwaza",
    name: "Vigwaza",
    region: "A7 · Dar → Morogoro",
    windows: [{ days: "mon_sun", opensHour: 0, closesHour: 24 }],
    blurb: "TANROADS virtual weigh-in-motion; vehicles are flagged for manual check if overweight.",
  },
  {
    id: "chalinze",
    name: "Chalinze",
    region: "A7/A14 junction · Morogoro road",
    windows: [{ days: "mon_sun", opensHour: 0, closesHour: 24 }],
    blurb: "Major junction weighbridge — cargo for the Northern Corridor branches here.",
  },
  {
    id: "mikumi",
    name: "Mikumi",
    region: "A7 · toward Iringa",
    windows: [{ days: "mon_sun", opensHour: 0, closesHour: 24 }],
    blurb: "On the Southern Highlands route; often busy on Monday mornings after weekend transit.",
  },
];
