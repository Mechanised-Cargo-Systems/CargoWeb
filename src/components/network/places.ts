export type NetworkMode = "all" | "sea" | "air" | "road";

export interface Place {
  id: string;
  name: string;
  sublabel: string;
  description: string;
  mode: NetworkMode;
  tag: string;
  /** [lng, lat] — omitted for network concepts that aren't a single real point. */
  coords?: [number, number];
}

// Dar es Salaam port and JNIA are real, publicly documented locations.
// "Regional corridors" and the WFG network are concepts, not a single point,
// so they're listed without a map pin rather than an invented coordinate.
export const PLACES: Place[] = [
  {
    id: "port",
    name: "Dar es Salaam Port",
    sublabel: "Sea imports and exports",
    description: "Tanzania's principal seaport, and the center of our ocean freight and customs clearance operations.",
    mode: "sea",
    tag: "SEA",
    coords: [39.2894, -6.83],
  },
  {
    id: "jnia",
    name: "JNIA",
    sublabel: "Air cargo and airport operations",
    description:
      "Julius Nyerere International Airport — deep-rooted operational strength built over 30 years of relationships with key authorities.",
    mode: "air",
    tag: "AIR",
    coords: [39.2026, -6.8781],
  },
  {
    id: "corridors",
    name: "Regional corridors",
    sublabel: "Full and less-than-truckload",
    description: "Road freight across East and Southern Africa's regional trade corridors, under full or less-than-truckload.",
    mode: "road",
    tag: "RD",
  },
  {
    id: "wfg",
    name: "World Freight Group",
    sublabel: "Global partner network",
    description: "Our membership in the World Freight Group extends our reach through partners and agents worldwide.",
    mode: "all",
    tag: "WFG",
  },
];
