import { getMarkets } from "@/lib/data/markets";
import { Widget, WidgetError } from "./Widget";

/**
 * Markets widget — headline rate is "1 USD = X TZS" because that's what
 * every importer in Tanzania actually quotes against. Cross-rates (EUR,
 * CNY, ZAR, GBP, KES) fill a compact grid underneath.
 */
export async function MarketsWidget() {
  const outcome = await getMarkets();
  if (!outcome.ok) {
    return <WidgetError heading="Markets" message={outcome.error} />;
  }

  const { data, fetchedAt } = outcome;
  const fmt = (n: number, digits = 2) =>
    new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

  const crosses: Array<[string, string]> = [
    ["EUR", fmt(data.rates.EUR, 3)],
    ["KES", fmt(data.rates.KES, 2)],
    ["CNY", fmt(data.rates.CNY, 2)],
    ["ZAR", fmt(data.rates.ZAR, 2)],
    ["GBP", fmt(data.rates.GBP, 3)],
  ];

  return (
    <Widget heading="Markets" eyebrow="RATES · USD BASE" timestamp={fetchedAt}>
      <div className="flex flex-col gap-1">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">1 USD BUYS</span>
        <div className="flex items-baseline gap-2">
          <span className="text-[length:clamp(28px,4vw,34px)] leading-none font-black tracking-[-0.025em] text-ink">
            {fmt(data.rates.TZS, 0)}
          </span>
          <span className="text-[13px] leading-none font-extrabold text-redink">TZS</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(48px,1fr))] gap-2 border-t border-line pt-3">
        {crosses.map(([code, value]) => (
          <div key={code} className="flex min-w-0 flex-col gap-0.5">
            <span className="font-mono text-[10px] leading-none font-semibold tracking-[0.06em] text-mute">{code}</span>
            <span className="truncate text-[12.5px] leading-tight font-bold text-ink">{value}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-[1.4] font-normal text-mute">
        Reference rates for planning — the TRA uses its own daily rate at the moment of declaration.
      </p>
    </Widget>
  );
}
