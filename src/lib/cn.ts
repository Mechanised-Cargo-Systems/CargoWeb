/**
 * Joins class names, skipping falsy values — for composing Tailwind class strings conditionally.
 *
 * It does not resolve conflicts (no tailwind-merge, to keep the client bundle lean): two utilities
 * that set the same property are won by whichever sits later in the generated stylesheet, not by
 * argument order. Give each property a single source — e.g. size/variant props that pick one class
 * — rather than overriding a component's base classes through `className`.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
