import { Tag } from "@/components/ui/Tag";
import { formatTimestampUTC } from "@/lib/formatDate";
import type { Metadata } from "@/types/Shipment";

function statusVariant(status?: string): "delivered" | "transit" | "warning" | "archived" {
  const s = (status ?? "").toLowerCase();
  if (s.includes("deliver")) return "delivered";
  if (s.includes("transit")) return "transit";
  if (!s) return "archived";
  return "warning";
}

export function ShipmentMetadataCard({ metadata }: { metadata: Metadata }) {
  const rows: [string, string][] = [
    ["Shipment Type", metadata.shipmentType ?? ""],
    ["Shipment Number", metadata.shipmentNumber ?? ""],
    ["Sealine Code", metadata.sealine ?? ""],
    ["Sealine Name", metadata.sealineName ?? ""],
  ].filter(([, value]) => value) as [string, string][];

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex items-center justify-between px-[22px] py-[18px]">
        <span className="text-[17px] leading-none font-extrabold">Shipment Metadata</span>
        {metadata.shippingStatus && <Tag variant={statusVariant(metadata.shippingStatus)}>{metadata.shippingStatus}</Tag>}
      </div>
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 border-t border-line px-[22px] py-3 text-sm leading-[1.3] font-medium">
          <span className="text-mute">{label}</span>
          <span className="text-right font-bold">{value}</span>
        </div>
      ))}
      {metadata.updatedAt && (
        <div className="flex justify-between gap-3 border-t border-line px-[22px] py-3 text-sm leading-[1.3] font-medium">
          <span className="text-mute">Last Updated</span>
          <span className="text-right font-mono text-[13px] leading-[1.3] font-medium">{formatTimestampUTC(metadata.updatedAt)}</span>
        </div>
      )}
      {metadata.warnings && metadata.warnings.length > 0 && (
        <div className="flex flex-col gap-1.5 px-[22px] pt-3 pb-[18px]">
          {metadata.warnings.map((warning, i) => (
            <span key={i} className="rounded-xl bg-wash px-3.5 py-2.5 text-[12.5px] leading-[1.4] font-medium text-redink">
              {warning}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
