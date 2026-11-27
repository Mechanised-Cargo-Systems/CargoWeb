import type { ComponentType } from "react";
import {
  GridIcon,
  FileIcon,
  FolderIcon,
  ToolsIcon,
  MegaphoneIcon,
  SettingsIcon,
  type IconProps,
} from "@/components/icons";

/**
 * One source of truth for the portal's primary nav. Both the bottom pill
 * and the ⌘K command palette read from this list, so any route added here
 * automatically appears in both.
 */
export interface PortalNavItem {
  id: string;
  label: string;
  href: string;
  icon: ComponentType<IconProps>;
  /** Shown in the ⌘K palette as a hint — short description of the page. */
  hint: string;
  /** True = restrict to admin role (added in Chunk 9). */
  adminOnly?: boolean;
}

export const portalNavItems: PortalNavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/portal/dashboard",
    icon: GridIcon,
    hint: "Operations widgets, your activity, and quick actions",
  },
  {
    id: "requests",
    label: "Requests",
    href: "/portal/requests",
    icon: FileIcon,
    hint: "Submit a new cargo request and follow the ones in flight",
  },
  {
    id: "documents",
    label: "Documents",
    href: "/portal/documents",
    icon: FolderIcon,
    hint: "All files across your requests and the template library",
  },
  {
    id: "tools",
    label: "Tools",
    href: "/portal/tools",
    icon: ToolsIcon,
    hint: "Calculators: CBM, container fit, duty estimator, incoterms…",
  },
  {
    id: "advisories",
    label: "Advisories",
    href: "/portal/advisories",
    icon: MegaphoneIcon,
    hint: "Customs updates, port notices, and freight advisories",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/portal/settings",
    icon: SettingsIcon,
    hint: "Profile, notification preferences, saved locations",
  },
];
