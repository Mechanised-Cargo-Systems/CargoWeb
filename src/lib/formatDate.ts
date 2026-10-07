// "30 May 2025" — publish dates, sidebar metadata.
export function formatLongDate(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Compact MM/DD/YYYY for table-style displays (e.g. container event rows).
export function formatShortDate(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

// Full UTC timestamp, stable between server and client render to avoid hydration mismatches.
export function formatTimestampUTC(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "Invalid Date";
  return date.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}
