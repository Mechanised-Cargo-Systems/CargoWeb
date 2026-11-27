/**
 * Starter HS code dataset — the ~80 codes most Tanzanian importers meet in
 * practice. Trimmed intentionally for MVP so the bundle stays small and the
 * search feels fast; the full WCO HS 2022 has >5,000 subheadings and lands
 * as a lazy-loaded JSON in a later chunk.
 *
 * `band` is the EAC CET (Common External Tariff) band commonly applied —
 * confirm per consignment against the current CET schedule; sensitive-items
 * can carry rates above 35%.
 */

export interface HsCode {
  /** 6-digit HS subheading. */
  code: string;
  description: string;
  chapter: string;
  /** EAC Common External Tariff band for this good — 0/10/25/35. */
  band: 0 | 10 | 25 | 35;
}

export const HS_CODES: HsCode[] = [
  // Live animals & meat
  { code: "0201.30", description: "Beef, boneless, fresh or chilled", chapter: "Meat", band: 25 },
  { code: "0202.30", description: "Beef, boneless, frozen", chapter: "Meat", band: 25 },
  { code: "0207.14", description: "Chicken cuts, frozen", chapter: "Meat", band: 25 },

  // Fish & seafood
  { code: "0303.89", description: "Frozen fish, other", chapter: "Fish & seafood", band: 25 },

  // Dairy
  { code: "0402.10", description: "Milk powder, not exceeding 1.5% fat", chapter: "Dairy", band: 25 },
  { code: "0406.90", description: "Cheese, other", chapter: "Dairy", band: 25 },

  // Cereals
  { code: "1001.99", description: "Wheat, other than seed", chapter: "Cereals", band: 35 },
  { code: "1006.30", description: "Rice, semi- or wholly milled", chapter: "Cereals", band: 35 },
  { code: "1005.90", description: "Maize (corn), other than seed", chapter: "Cereals", band: 35 },

  // Oils & fats
  { code: "1507.90", description: "Soya-bean oil, refined", chapter: "Oils & fats", band: 25 },
  { code: "1511.90", description: "Palm oil, refined", chapter: "Oils & fats", band: 25 },

  // Sugars
  { code: "1701.99", description: "Cane or beet sugar, refined", chapter: "Sugars", band: 35 },

  // Beverages
  { code: "2202.10", description: "Soft drinks (sweetened waters)", chapter: "Beverages", band: 25 },
  { code: "2204.21", description: "Wine in bottles ≤2L", chapter: "Beverages", band: 25 },

  // Pharma
  { code: "3004.90", description: "Medicaments, retail-packed", chapter: "Pharmaceutical", band: 0 },
  { code: "3002.15", description: "Vaccines for human medicine", chapter: "Pharmaceutical", band: 0 },

  // Chemicals
  { code: "3105.20", description: "NPK mineral fertilisers", chapter: "Chemicals", band: 0 },
  { code: "3808.91", description: "Insecticides, retail packed", chapter: "Chemicals", band: 10 },

  // Plastics & rubber
  { code: "3901.10", description: "Polyethylene, specific gravity < 0.94, primary form", chapter: "Plastics", band: 0 },
  { code: "3917.21", description: "Tubes, pipes, hoses of polyethylene", chapter: "Plastics", band: 25 },
  { code: "4011.10", description: "New pneumatic tyres, cars", chapter: "Rubber", band: 25 },
  { code: "4011.20", description: "New pneumatic tyres, buses/lorries", chapter: "Rubber", band: 10 },

  // Paper
  { code: "4802.69", description: "Uncoated writing paper, other", chapter: "Paper", band: 25 },
  { code: "4818.10", description: "Toilet paper", chapter: "Paper", band: 25 },

  // Textiles & apparel
  { code: "5208.52", description: "Woven cotton fabric, printed", chapter: "Textiles", band: 25 },
  { code: "6109.10", description: "T-shirts, cotton, knitted", chapter: "Apparel", band: 25 },
  { code: "6203.42", description: "Men's trousers, cotton", chapter: "Apparel", band: 25 },

  // Footwear
  { code: "6403.99", description: "Footwear with leather upper, other", chapter: "Footwear", band: 25 },
  { code: "6404.19", description: "Footwear with textile upper, other", chapter: "Footwear", band: 25 },

  // Construction materials
  { code: "2523.29", description: "Portland cement, other", chapter: "Construction", band: 35 },
  { code: "7210.49", description: "Flat-rolled iron/steel, galvanised, other", chapter: "Construction", band: 10 },
  { code: "7214.20", description: "Reinforcing bars (rebar)", chapter: "Construction", band: 10 },

  // Metals
  { code: "7308.90", description: "Structures and parts of iron/steel, other", chapter: "Metals", band: 25 },
  { code: "7604.29", description: "Aluminium bars, rods and profiles, other", chapter: "Metals", band: 10 },

  // Machinery (capital goods — often 0%)
  { code: "8408.90", description: "Compression-ignition engines, other", chapter: "Machinery", band: 0 },
  { code: "8413.70", description: "Centrifugal pumps, other", chapter: "Machinery", band: 0 },
  { code: "8429.52", description: "Excavators, 360° upper structure", chapter: "Machinery", band: 0 },
  { code: "8432.29", description: "Harrows, scarifiers, cultivators", chapter: "Machinery", band: 0 },
  { code: "8471.30", description: "Portable automatic data processing machines (laptops)", chapter: "Machinery", band: 0 },
  { code: "8471.60", description: "Input or output units for computers", chapter: "Machinery", band: 0 },
  { code: "8504.40", description: "Static converters (inverters, UPS)", chapter: "Machinery", band: 10 },

  // Vehicles
  { code: "8703.23", description: "Passenger cars, 1,500-3,000cc petrol", chapter: "Vehicles", band: 25 },
  { code: "8703.32", description: "Passenger cars, 1,500-2,500cc diesel", chapter: "Vehicles", band: 25 },
  { code: "8704.21", description: "Goods vehicles, diesel, GVW ≤ 5t", chapter: "Vehicles", band: 25 },
  { code: "8704.22", description: "Goods vehicles, diesel, GVW 5-20t", chapter: "Vehicles", band: 10 },
  { code: "8711.20", description: "Motorcycles, 50-250cc", chapter: "Vehicles", band: 25 },

  // Electronics
  { code: "8517.13", description: "Smartphones", chapter: "Electronics", band: 0 },
  { code: "8528.72", description: "Television receivers, colour, with display", chapter: "Electronics", band: 25 },
  { code: "8544.42", description: "Electric conductors fitted with connectors ≤1000V", chapter: "Electronics", band: 25 },

  // Solar & energy
  { code: "8541.43", description: "Photovoltaic cells assembled in modules", chapter: "Energy", band: 0 },
  { code: "8507.60", description: "Lithium-ion batteries", chapter: "Energy", band: 10 },

  // Furniture
  { code: "9403.60", description: "Wooden furniture, other", chapter: "Furniture", band: 25 },
  { code: "9403.20", description: "Metal furniture, other", chapter: "Furniture", band: 25 },

  // Household & misc
  { code: "3401.20", description: "Soap in other forms (bars, cakes)", chapter: "Household", band: 25 },
  { code: "3304.99", description: "Cosmetics and skincare, other", chapter: "Cosmetics", band: 25 },
  { code: "4202.12", description: "Suitcases with outer surface of plastic/textile", chapter: "Luggage", band: 25 },
  { code: "9503.00", description: "Toys and children's cycles", chapter: "Toys", band: 25 },
];
