"use client";

import { useEffect, useRef, useState } from "react";
import type { Locker, Size } from "@/lib/types";

const SIZE_RANK: Record<Size, number> = { S: 0, M: 1, L: 2, XL: 3 };

/** Approximate real-world coordinates (Bhubaneswar) for each demo locker. */
const COORDS: Record<string, [number, number]> = {
  "LOC-INFOCITY": [20.3478, 85.8148],
  "LOC-KIIT": [20.3532, 85.8197],
  "LOC-HOSTEL": [20.3501, 85.8172],
  "LOC-ESPLANADE": [20.2708, 85.8526],
  "LOC-RAILWAY": [20.2644, 85.8427],
  "LOC-APARTMENT": [20.2692, 85.8314],
};

interface Props {
  lockers: Locker[];
  compartments: { lockerId: string; status: string; size: Size }[];
  selectedId: string;
  onSelect: (id: string) => void;
  size: Size;
  matchedIds: Set<string> | null;
}

export default function LockerMapLeaflet({
  lockers,
  compartments,
  selectedId,
  onSelect,
  size,
  matchedIds,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  // Leaflet is loaded dynamically inside the effect (window-only library).
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  const [ready, setReady] = useState(0);
  const fittedRef = useRef(false);

  // Init map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        scrollWheelZoom: true,
        dragging: true,
        touchZoom: true,
        doubleClickZoom: true,
        boxZoom: false,
        zoomControl: true,
      }).setView([20.3075, 85.8345], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);
      markersRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setReady(1);
      // Force correct tile sizing after fonts/layout settle.
      setTimeout(() => map.invalidateSize(), 250);
    })();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = null;
      }
    };
  }, []);

  // Rebuild markers when selection / availability / search changes.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();

    for (const locker of lockers) {
      const coords = COORDS[locker.id];
      if (!coords) continue;
      const fits = compartments.filter(
        (c) => c.lockerId === locker.id && c.status === "free" && SIZE_RANK[c.size] >= SIZE_RANK[size],
      ).length;
      const selected = locker.id === selectedId;
      const dimmed = matchedIds !== null && !matchedIds.has(locker.id);
      const bg = selected ? "#059669" : fits > 0 ? "#0F1E3D" : "#94A3B8";
      const ring = selected ? "box-shadow:0 0 0 6px rgba(16,185,129,.25);" : "";
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:34px;height:34px;border-radius:9999px;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;border:3px solid #fff;box-shadow:0 4px 10px rgba(15,30,61,.35);${ring}opacity:${dimmed ? 0.35 : 1}">${fits}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      const marker = L.marker(coords, { icon, title: locker.name });
      marker.on("click", () => onSelectRef.current(locker.id));
      marker.bindPopup(
        `<div style="font-family:inherit;min-width:170px">
           <div style="font-weight:800;font-size:13px;color:#0F1E3D">${locker.name}</div>
           <div style="font-size:11px;color:#64748B;margin-top:2px">${locker.area} · ${locker.walkTime}</div>
           <div style="font-size:11px;font-weight:700;color:#047857;margin-top:4px">${fits} ${size}-or-larger compartment${fits === 1 ? "" : "s"} free</div>
         </div>`,
      );
      marker.addTo(layer);
    }

    if (!fittedRef.current && lockers.length > 0) {
      const bounds = lockers
        .map((l) => COORDS[l.id])
        .filter((c): c is [number, number] => Boolean(c));
      if (bounds.length > 0) {
        map.fitBounds(L.latLngBounds(bounds), { padding: [28, 28] });
        fittedRef.current = true;
      }
    }
  }, [lockers, compartments, selectedId, size, matchedIds, ready]);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm isolate">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
        <span>Bhubaneswar locker map</span>
        <span className="text-slate-400 normal-case tracking-normal">Drag to move · Scroll/pinch to zoom</span>
      </div>
      <div
        ref={containerRef}
        className="h-[320px] w-full bg-slate-100"
        role="application"
        aria-label="Interactive map of Bounzo locker locations in Bhubaneswar. Drag to pan, scroll or pinch to zoom, tap a pin to select a locker."
      />
    </div>
  );
}
