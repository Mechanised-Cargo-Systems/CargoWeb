"use client";

import { useEffect, useRef } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import type { Place } from "./places";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

function currentTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function styleFor(theme: "light" | "dark") {
  return theme === "dark" ? "mapbox://styles/mapbox/dark-v11" : "mapbox://styles/mapbox/light-v11";
}

interface NetworkMapProps {
  places: Place[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function NetworkMap({ places, selectedId, onSelect }: NetworkMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<Record<string, any>>({});
  // Latest-props pattern: keep stable refs so the one-shot map init effect
  // below never has to re-run when onSelect / selectedId change.
  const onSelectRef = useRef(onSelect);
  const selectedIdRef = useRef(selectedId);
  useEffect(() => {
    onSelectRef.current = onSelect;
    selectedIdRef.current = selectedId;
  });

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current) return;
    let cancelled = false;

    import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (cancelled || !containerRef.current) return;
      mapboxgl.accessToken = MAPBOX_TOKEN;

      const map = new mapboxgl.Map({
        container: containerRef.current,
        style: styleFor(currentTheme()),
        center: [39.25, -6.85],
        zoom: 10.2,
        attributionControl: false,
      });
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
      map.addControl(new mapboxgl.AttributionControl({ compact: true }));
      mapRef.current = map;

      places
        .filter((p) => p.coords)
        .forEach((p) => {
          const el = document.createElement("button");
          el.type = "button";
          // Mapbox owns this element, so state is driven by a data attribute rather than React classes.
          el.className =
            "size-[18px] cursor-pointer rounded-pill border-[3px] border-surface bg-surface shadow-[0_0_0_2px_var(--red)] transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] hover:scale-120 data-[active=true]:scale-150 data-[active=true]:bg-red";
          el.dataset.active = String(p.id === selectedIdRef.current);
          el.setAttribute("aria-label", p.name);
          el.addEventListener("click", () => onSelectRef.current(p.id));
          const marker = new mapboxgl.Marker({ element: el }).setLngLat(p.coords!).addTo(map);
          markersRef.current[p.id] = { marker, el };
        });

      return () => undefined;
    });

    const observer = new MutationObserver(() => {
      mapRef.current?.setStyle(styleFor(currentTheme()));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      cancelled = true;
      observer.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    Object.entries(markersRef.current).forEach(([id, { el }]) => {
      el.dataset.active = String(id === selectedId);
    });
    const selected = places.find((p) => p.id === selectedId);
    if (selected?.coords && mapRef.current) {
      mapRef.current.flyTo({ center: selected.coords, zoom: 11, speed: 0.8 });
    }
  }, [selectedId, places]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex size-full min-h-[460px] flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_1px_1px,var(--hair)_1.2px,transparent_0)] bg-size-[22px_22px] p-6 text-center">
        <span className="font-mono text-[11px] leading-none font-bold tracking-widest text-mute">MAP NOT CONFIGURED</span>
        <p className="max-w-[280px] text-[13px] leading-normal font-normal text-mute">Set NEXT_PUBLIC_MAPBOX_TOKEN to enable the live map.</p>
      </div>
    );
  }

  return <div ref={containerRef} className="size-full min-h-[460px] [&_.mapboxgl-ctrl-logo]:opacity-60" />;
}
