// Facts and structure shared across the whole site — nav, footer, SEO defaults.
// Page-specific copy lives with the page that renders it, not here.

export const company = {
  name: "Mechanised Cargo Systems (T) LTD",
  shortName: "Mechanised",
  role: "Logistics Body",
  email: "seaoperations@mechanisedcargo.com",
  location: "Dar es Salaam, Tanzania",
  founded: 1991,
  timezone: "Africa/Dar_es_Salaam",
};

export const bookCallUrl = "https://calendly.com/abzyjani/new-meeting";

// Falls back to the production domain; override per-environment via NEXT_PUBLIC_SITE_URL.
export const baseURL = process.env.NEXT_PUBLIC_SITE_URL || "https://mechanisedcargo.com";

export type NavIcon =
  | "home"
  | "solutions"
  | "tracking"
  | "quote"
  | "company"
  | "resources"
  | "network"
  | "contact"
  | "portal";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: NavIcon;
};

// The pill's three sliding-highlight items — tracked for active/indicator state.
export const primaryNavItems: NavItem[] = [
  { id: "home", label: "Home", href: "/", icon: "home" },
  { id: "solutions", label: "Solutions", href: "/solutions", icon: "solutions" },
  { id: "tracking", label: "Tracking", href: "/tracking", icon: "tracking" },
];

// Always red-filled, never part of the sliding highlight — a standing CTA.
export const quoteNavItem: NavItem = { id: "quote", label: "Quote", href: "/quote", icon: "quote" };

// Behind the pill's "More" trigger — each gets a one-line sublabel in the menu.
export const moreNavItems: (NavItem & { sublabel: string })[] = [
  { id: "company", label: "Company", href: "/company", icon: "company", sublabel: "Who we are" },
  { id: "resources", label: "Resources", href: "/resources", icon: "resources", sublabel: "Documents and guides" },
  { id: "network", label: "Network", href: "/network", icon: "network", sublabel: "Ports, airports, corridors" },
  { id: "contact", label: "Contact", href: "/contact", icon: "contact", sublabel: "Offices and channels" },
  { id: "portal", label: "Client portal", href: "/portal", icon: "portal", sublabel: "Your shipments" },
];

export const footerLinks: NavItem[] = [...primaryNavItems, quoteNavItem, ...moreNavItems];
