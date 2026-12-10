import { cn } from "@/lib/cn";

/**
 * Shared form-field class tokens used across every portal form. Two sizes:
 * "sm" for in-app forms (settings, new-request, admin advisory) and "lg"
 * for the landing-page auth form + password-reset where fields are slightly
 * taller and larger to feel welcoming on a full-page layout.
 *
 * D1 cosmetic refactor — previously ~26 label/input sites across 5 forms
 * each defined their own inline FIELD and LABEL class constants with
 * near-identical values.
 */

export const LABEL_CLASSES = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

const FIELD_BASE =
  "rounded-input border border-line bg-sunk font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60";

export const FIELD_CLASSES = cn(FIELD_BASE, "px-4 py-3 text-[14.5px] leading-none");

export const FIELD_CLASSES_LG = cn(
  FIELD_BASE,
  "px-4 py-3.5 text-[15px] leading-none transition-[border-color,box-shadow] duration-200 ease-lift aria-[invalid=true]:border-red",
);
