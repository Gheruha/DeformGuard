"use client";

import { useEffect, useRef, useState } from "react";
import * as L from "leaflet";
import { LocateFixed, MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ArchiveCell } from "@/lib/archive-view";

export default function CellMap({ cells, selectedId, onSelect }: {
  cells: ArchiveCell[]; selectedId: string; onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef(new Map<string, L.Rectangle>());
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, { scrollWheelZoom: false, zoomControl: true, minZoom: 10, maxZoom: 16 });
    map.current = instance;
    const bounds = L.latLngBounds(cells.flatMap(c => [[c.south, c.west], [c.north, c.east]] as L.LatLngTuple[]));
    instance.fitBounds(bounds, { padding: [50, 50] });
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      keepBuffer: 0,
    }).addTo(instance);
    tiles.on("tileerror", () => setTileError(true));
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(instance);
    cells.forEach((cell, index) => {
      const layer = L.rectangle([[cell.south, cell.west], [cell.north, cell.east]], {
        color: "#0f766e", fillColor: "#14b8a6", fillOpacity: 0.12, weight: 1.5,
      }).addTo(instance);
      layer.bindTooltip(`Cell ${String(index + 1).padStart(2, "0")}`, { permanent: true, direction: "center", className: "archive-cell-label" });
      layer.on("click", () => onSelect(cell.cell_id));
      layers.current.set(cell.cell_id, layer);
    });
    const observer = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
    observer.observe(container.current);
    const currentLayers = layers.current;
    return () => { observer.disconnect(); currentLayers.clear(); instance.remove(); map.current = null; };
  }, [cells, onSelect]);

  useEffect(() => {
    layers.current.forEach((layer, id) => {
      layer.setStyle({ fillOpacity: id === selectedId ? 0.42 : 0.1, weight: id === selectedId ? 3 : 1.5, color: id === selectedId ? "#064e3b" : "#0f766e" });
      layer.getTooltip()?.getElement()?.classList.toggle("selected", id === selectedId);
      if (id === selectedId) layer.bringToFront();
    });
  }, [selectedId, cells]);

  return (
    <div className="relative isolate z-0">
      <div ref={container} className="h-[340px] w-full bg-muted sm:h-[420px]" role="region" aria-label="Map of native measurement cells near Umka. Use the cell selector below for keyboard access." />
      <Button variant="secondary" size="sm" className="absolute right-3 top-3 z-[500] border border-border shadow-sm" onClick={() => {
        const bounds = L.latLngBounds(cells.flatMap(c => [[c.south, c.west], [c.north, c.east]] as L.LatLngTuple[]));
        map.current?.fitBounds(bounds, { padding: [50, 50], animate: false });
      }}><LocateFixed aria-hidden="true" className="size-4" />Fit cells</Button>
      {tileError ? <div role="status" className="absolute bottom-8 left-3 right-3 z-[500] flex items-start gap-2 rounded-lg border border-border bg-card/95 p-3 text-xs text-foreground"><MapPinOff aria-hidden="true" className="size-4 shrink-0" />Some basemap tiles could not load. Cell footprints and the selector remain usable.</div> : null}
    </div>
  );
}
