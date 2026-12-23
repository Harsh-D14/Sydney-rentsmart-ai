"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  Popup,
  Marker,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { TrainStation } from "@/lib/commute";
import { useDisplayMode } from "@/lib/display-mode";
import type { MapPoint, MapWrapperProps } from "./MapWrapper";

// NOTE: this file must never import "@/lib/suburbs" (not even for types): it
// would pull the whole suburb dataset into the browser bundle. Everything the
// map draws arrives through `points`.
//
// Every <Marker> below uses a divIcon, so Leaflet's default image icons (and
// any URL override for them) are not needed.

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const SYDNEY_CENTER: [number, number] = [-33.8688, 151.2093];
const DEFAULT_ZOOM = 11;
/** Below this width a map centred on the city is half ocean, so it sits further west. */
const NARROW_MAP_PX = 700;
const NARROW_CENTER: [number, number] = [-33.86, 151.106];
const POPUP_OPEN_DELAY_MS = 1600; // just after the 1.5 s flyTo lands

// Chosen so the four colours split Sydney's postcodes much as they did before
// the 2026 rents (about 40, 80, 80 and 30). Look again when rents move.
const RENT_TIERS = [
  { max: 650, color: "#22c55e", contrast: "#3ddc7a", label: "Under $650/wk" },
  { max: 800, color: "#eab308", contrast: "#ffd21f", label: "$650–800/wk" },
  { max: 1000, color: "#f97316", contrast: "#ff9130", label: "$800–1,000/wk" },
  { max: Infinity, color: "#ef4444", contrast: "#ff6b66", label: "Over $1,000/wk" },
] as const;

const STATION_COLOR = "#7c3aed";
const INK = "#14202b";
const DIMMED_COLOR = "#94a3b8";
const ROUTE_COLOR = "#3b82f6";

/** 0 (cheapest) to 3. */
function rentTier(rent: number): number {
  return RENT_TIERS.findIndex((tier) => rent <= tier.max);
}

function circleRadius(bonds: number): number {
  const minR = 4;
  const maxR = 22;
  const clamped = Math.max(1, Math.min(bonds, 35000));
  const t = Math.log(clamped) / Math.log(35000);
  return minR + t * (maxR - minR);
}

function stationTypeLabel(type: TrainStation["type"]): string {
  switch (type) {
    case "ferry":
      return "Ferry";
    case "metro":
      return "Metro";
    case "light_rail":
      return "Light Rail";
    default:
      return "Train";
  }
}

/** Circle size on screen: bigger when selected, smaller when filtered out. */
function shownRadius(bonds: number, isSelected: boolean, isDimmed: boolean): number {
  return circleRadius(bonds) * (isSelected ? 2 : isDimmed ? 0.7 : 1);
}

type ViewTarget = "point" | "workplace";
type LatLng = { lat: number; lng: number };

/** Where the map starts and where Reset goes: around the workplace, if there is one. */
function homeCenter(map: L.Map, workLat: number | null, workLng: number | null): [number, number] {
  if (workLat !== null && workLng !== null) return [workLat, workLng];
  return map.getSize().x < NARROW_MAP_PX ? NARROW_CENTER : SYDNEY_CENTER;
}

// ---------------------------------------------------------------------------
// Map controller — flyTo for selection, toggle, and manual reset
// ---------------------------------------------------------------------------

function MapController({
  selectedKey,
  selectedPoint,
  viewTarget,
  workplace,
  resetKey,
}: {
  selectedKey: string | null;
  selectedPoint: MapPoint | null;
  viewTarget: ViewTarget;
  workplace: LatLng | null;
  resetKey: number;
}) {
  const map = useMap();
  const prev = useRef<{ key: string | null; target: ViewTarget; resetKey: number }>({
    key: null,
    target: "point",
    resetKey: 0,
  });

  const pointLat = selectedPoint?.lat ?? null;
  const pointLng = selectedPoint?.lng ?? null;
  const workLat = workplace?.lat ?? null;
  const workLng = workplace?.lng ?? null;

  // Opening position, once. With a suburb already selected, the effect below
  // flies there instead, and this must not cut that flight short.
  const placed = useRef(false);
  useEffect(() => {
    if (placed.current) return;
    placed.current = true;
    if (!selectedKey) {
      map.setView(homeCenter(map, workLat, workLng), DEFAULT_ZOOM, { animate: false });
    }
  }, [map, selectedKey, workLat, workLng]);

  useEffect(() => {
    // Manual reset — user clicked "Reset" while nothing was selected
    if (resetKey !== prev.current.resetKey) {
      prev.current.resetKey = resetKey;
      if (!selectedKey) {
        map.flyTo(homeCenter(map, workLat, workLng), DEFAULT_ZOOM, { duration: 1 });
      }
    }

    if (!selectedKey) {
      if (prev.current.key) {
        map.flyTo(homeCenter(map, workLat, workLng), DEFAULT_ZOOM, { duration: 1 });
      }
      prev.current = { ...prev.current, key: null, target: "point" };
      return;
    }

    if (selectedKey !== prev.current.key) {
      if (pointLat !== null && pointLng !== null) {
        map.flyTo([pointLat, pointLng], 14, { duration: 1.5 });
      }
      prev.current = { ...prev.current, key: selectedKey, target: "point" };
      return;
    }

    if (viewTarget !== prev.current.target) {
      if (viewTarget === "workplace" && workLat !== null && workLng !== null) {
        map.flyTo([workLat, workLng], 14, { duration: 2 });
      } else if (pointLat !== null && pointLng !== null) {
        map.flyTo([pointLat, pointLng], 14, { duration: 2 });
      }
      prev.current = { ...prev.current, target: viewTarget };
    }
  }, [map, selectedKey, pointLat, pointLng, viewTarget, workLat, workLng, resetKey]);

  return null;
}

// ---------------------------------------------------------------------------
// Selected point — pulsing marker whose popup opens once the fly-to lands
// ---------------------------------------------------------------------------

function SelectedMarker({
  point,
  icon,
  rentLabel,
}: {
  point: MapPoint;
  icon: L.DivIcon;
  rentLabel: string;
}) {
  const markerRef = useRef<L.Marker | null>(null);
  const pointKey = point.key;

  useEffect(() => {
    const timer = setTimeout(() => markerRef.current?.openPopup(), POPUP_OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pointKey]);

  return (
    <Marker
      ref={markerRef}
      position={[point.lat, point.lng]}
      icon={icon}
      zIndexOffset={1000}
    >
      <Popup offset={[0, -8]}>
        <div className="min-w-[160px] text-sm leading-relaxed">
          <p className="text-base font-bold text-slate-900">{point.name}</p>
          <p className="text-xs text-slate-400">{point.postcode}</p>
          <p className="text-sm font-semibold text-primary">
            ${point.rent}/wk {rentLabel.toLowerCase()}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {point.bonds.toLocaleString("en-AU")} rental bonds
            {point.lowSample && " · limited data"}
          </p>
        </div>
      </Popup>
    </Marker>
  );
}

// ---------------------------------------------------------------------------
// High contrast: rent is never shown by colour alone, so each circle carries
// its level, 1 (cheapest) to 4, the same number as in the key
// ---------------------------------------------------------------------------

const MIN_RADIUS_FOR_NUMBER = 8;

function RentNumbers({ circles }: { circles: { point: MapPoint; radius: number }[] }) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const visible = useMemo(() => {
    const placed = circles.map((c) => ({
      ...c,
      at: map.project([c.point.lat, c.point.lng], zoom),
    }));
    // Later circles are drawn on top. Where they overlap, only the top one
    // shows its number, or the numbers would pile up.
    return placed.filter(
      (c, i) =>
        c.radius >= MIN_RADIUS_FOR_NUMBER &&
        !placed.slice(i + 1).some((above) => above.at.distanceTo(c.at) < above.radius + 3),
    );
  }, [circles, map, zoom]);

  return visible.map(({ point }) => (
    <Marker
      key={point.key}
      position={[point.lat, point.lng]}
      icon={NUMBER_ICONS[rentTier(point.rent)]}
      interactive={false}
      keyboard={false}
    />
  ));
}

const NUMBER_ICONS = RENT_TIERS.map((_, i) =>
  L.divIcon({ className: "rent-number", html: String(i + 1), iconSize: [20, 20], iconAnchor: [10, 10] }),
);

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface SydneyMapProps extends Omit<MapWrapperProps, "heightClass"> {
  stations?: TrainStation[];
}

const NO_STATIONS: TrainStation[] = [];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function SydneyMap({
  points,
  highlighted,
  filtersActive = false,
  showStations = true,
  stations = NO_STATIONS,
  selectedKey = null,
  workplace = null,
  route = null,
  rentLabel = "Median rent",
  onResetView,
  resetBeside = false,
}: SydneyMapProps) {
  const highContrast = useDisplayMode() === "contrast";
  const selectedPoint = useMemo(
    () => (selectedKey ? points.find((p) => p.key === selectedKey) ?? null : null),
    [selectedKey, points],
  );

  // The suburb/workplace toggle belongs to one selection: it is stored with
  // the key it was made for, so a new selection starts back on the point
  // without an effect having to reset it.
  const [view, setView] = useState<{ key: string | null; target: ViewTarget }>({
    key: null,
    target: "point",
  });
  const viewTarget: ViewTarget = view.key === selectedKey ? view.target : "point";
  const [resetKey, setResetKey] = useState(0);

  const toggleViewTarget = () => {
    setView({ key: selectedKey, target: viewTarget === "point" ? "workplace" : "point" });
  };

  const handleResetMap = () => {
    onResetView?.();
    setView({ key: null, target: "point" });
    setResetKey((k) => k + 1);
  };

  const pulseIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: '<div class="marker-pulse"></div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    [],
  );

  const workplaceIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: '<div class="workplace-marker"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    [],
  );

  // Line between the selected point and the workplace: the routed geometry
  // when the page supplies one, otherwise a plain straight line. No time is
  // shown on it, because a straight line says nothing about travel time.
  const hasRoute = !!route && route.length >= 2;
  const straightLine: [number, number][] | null =
    !hasRoute && selectedPoint && workplace
      ? [
          [selectedPoint.lat, selectedPoint.lng],
          [workplace.lat, workplace.lng],
        ]
      : null;

  // Every circle as drawn, in drawing order
  const circles = useMemo(
    () =>
      points.map((point) => {
        const isHighlighted = highlighted?.has(point.key) ?? false;
        const isSelected = point.key === selectedKey;
        const isDimmed = filtersActive && !isHighlighted && !isSelected;
        const radius = shownRadius(point.bonds, isSelected, isDimmed);
        return { point, isHighlighted, isSelected, isDimmed, radius };
      }),
    [points, highlighted, selectedKey, filtersActive],
  );
  const numbered = useMemo(() => circles.filter((c) => !c.isDimmed && !c.isSelected), [circles]);

  return (
    <div className="relative w-full">
      <div className="relative h-[var(--map-h)] w-full">
        <MapContainer
          center={SYDNEY_CENTER}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom
          className="h-full w-full rounded-xl"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController
            selectedKey={selectedKey}
            selectedPoint={selectedPoint}
            viewTarget={viewTarget}
            workplace={workplace}
            resetKey={resetKey}
          />

          {/* Area markers */}
          {circles.map(({ point: p, isHighlighted, isSelected, isDimmed, radius }) => {
            const tier = RENT_TIERS[rentTier(p.rent)];
            const color = highContrast ? tier.contrast : tier.color;
            const others = (p.names ?? []).filter((n) => n !== p.name);
            const dwellingEntries = Object.entries(p.dwellingTypes ?? {});

            return (
              <CircleMarker
                key={p.key}
                center={[p.lat, p.lng]}
                radius={radius}
                pathOptions={{
                  // The selected suburb keeps its rent colour and gets a bold ring
                  color: isDimmed
                    ? DIMMED_COLOR
                    : highContrast
                      ? "#000"
                      : isSelected || isHighlighted
                        ? INK
                        : color,
                  weight: isSelected ? (highContrast ? 6 : 4) : isDimmed ? 0.5 : isHighlighted ? 3 : highContrast ? 2.5 : 1.5,
                  // Dashed outline marks a thin sample (few bonds behind the figure)
                  dashArray: p.lowSample ? "3 4" : undefined,
                  fillColor: isDimmed ? DIMMED_COLOR : color,
                  fillOpacity: isDimmed ? 0.15 : highContrast ? 1 : isSelected || isHighlighted ? 0.9 : 0.55,
                }}
              >
                <Tooltip direction="top" offset={[0, -radius]} opacity={0.95}>
                  <span className="text-xs font-semibold">{p.name}</span>
                  <br />
                  <span className="text-xs">${p.rent}/wk</span>
                  {p.lowSample && (
                    <>
                      <br />
                      <span className="text-xs text-slate-500">limited data</span>
                    </>
                  )}
                </Tooltip>

                {!isSelected && (
                  <Popup>
                    <div className="min-w-[180px] text-sm leading-relaxed">
                      <p className="text-base font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.postcode}</p>
                      {others.length > 0 && (
                        <p className="text-xs text-slate-400">
                          Also covers: {others.slice(0, 3).join(", ")}
                          {others.length > 3 && ` +${others.length - 3} more`}
                        </p>
                      )}
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                        <span className="text-slate-500">{rentLabel}</span>
                        <span className="font-semibold">${p.rent}/wk</span>
                        {p.rent1bed != null && (
                          <>
                            <span className="text-slate-500">1-bed</span>
                            <span>${p.rent1bed}/wk</span>
                          </>
                        )}
                        {p.rent2bed != null && (
                          <>
                            <span className="text-slate-500">2-bed</span>
                            <span>${p.rent2bed}/wk</span>
                          </>
                        )}
                        {p.rent3bed != null && (
                          <>
                            <span className="text-slate-500">3-bed</span>
                            <span>${p.rent3bed}/wk</span>
                          </>
                        )}
                        {p.medianIncome != null && (
                          <>
                            <span className="text-slate-500">Median income</span>
                            <span>${p.medianIncome}/wk</span>
                          </>
                        )}
                        <span className="text-slate-500">Bonds</span>
                        <span>
                          {p.bonds.toLocaleString("en-AU")}
                          {p.lowSample && " (limited data)"}
                        </span>
                      </div>
                      {dwellingEntries.length > 0 && (
                        <p className="mt-2 text-xs text-slate-400">
                          {dwellingEntries
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 3)
                            .map(([t, pct]) => `${t} ${pct}%`)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </Popup>
                )}
              </CircleMarker>
            );
          })}

          {highContrast && <RentNumbers circles={numbered} />}

          {/* Pulsing marker + popup for the selected point */}
          {selectedPoint && <SelectedMarker point={selectedPoint} icon={pulseIcon} rentLabel={rentLabel} />}

          {/* Workplace diamond marker — always visible */}
          {workplace && (
            <Marker
              position={[workplace.lat, workplace.lng]}
              icon={workplaceIcon}
              zIndexOffset={900}
            >
              <Tooltip
                permanent
                direction="right"
                offset={[12, 0]}
                className="workplace-tooltip"
              >
                <span>{"🏢"} Your Workplace</span>
              </Tooltip>
            </Marker>
          )}

          {/* Routed geometry (solid) when supplied by the page */}
          {hasRoute && route && (
            <Polyline
              positions={route}
              pathOptions={{ color: ROUTE_COLOR, weight: 4, opacity: 0.8 }}
            />
          )}

          {/* Otherwise a plain straight line, selected point to workplace */}
          {straightLine && (
            <Polyline
              positions={straightLine}
              pathOptions={{
                color: ROUTE_COLOR,
                dashArray: "10, 10",
                weight: 3,
                opacity: 0.7,
              }}
            />
          )}

          {/* Station, wharf and light rail stop markers */}
          {showStations &&
            stations.map((st) => (
              <CircleMarker
                key={`station-${st.name}`}
                center={[st.lat, st.lng]}
                radius={5}
                pathOptions={{
                  color: "#fff",
                  weight: 1.5,
                  fillColor: STATION_COLOR,
                  fillOpacity: 0.9,
                }}
              >
                <Tooltip direction="top" offset={[0, -5]} opacity={0.95}>
                  <span className="text-xs font-semibold">{st.name}</span>
                  <br />
                  <span className="text-xs text-slate-500">
                    {stationTypeLabel(st.type)} — {st.lines.join(", ")}
                  </span>
                </Tooltip>
              </CircleMarker>
            ))}
        </MapContainer>

        {/* ---------------------------------------------------------------- */}
        {/* Reset Map — always visible, top-left below zoom controls */}
        {/* ---------------------------------------------------------------- */}
        <div
          className={`pointer-events-none absolute left-3 z-[1000] top-20 ${
            resetBeside ? "sm:top-3 sm:left-14" : ""
          }`}
        >
          <button
            type="button"
            onClick={handleResetMap}
            className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-200 bg-card px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-card hover:text-primary"
            title="Reset to full Sydney view"
            aria-label="Reset map to full Sydney view"
          >
            {/* Home icon (inline SVG) */}
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            Reset
          </button>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Selection controls — top-right */}
        {/* ---------------------------------------------------------------- */}
        {selectedKey && (
          <div className="pointer-events-none absolute top-3 right-3 z-[1000] flex flex-col items-end gap-2">
            {/* Toggle selected point ↔ workplace */}
            {workplace && (
              <button
                type="button"
                onClick={toggleViewTarget}
                className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-blue-200 bg-card px-4 py-2 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-50"
              >
                {viewTarget === "point" ? "Show Workplace →" : "← Show Suburb"}
              </button>
            )}

            {/* View indicator badge */}
            <div className="pointer-events-none rounded-lg bg-card px-3 py-1 text-[11px] font-medium text-slate-600">
              {viewTarget === "workplace" && workplace
                ? `🏢 ${workplace.name}`
                : `📍 ${selectedPoint?.name ?? selectedKey}`}
            </div>
          </div>
        )}

      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Key: on the map, or under it on a phone where it would cover it */}
      {/* ---------------------------------------------------------------- */}
      <div className="z-[1000] border-slate-200 bg-card px-4 py-3 sm:absolute sm:bottom-4 sm:left-4 sm:rounded-lg sm:border sm:px-3 sm:py-2.5">
        <p className="mb-1.5 text-xs font-semibold text-primary sm:text-[11px] sm:text-slate-600">
          {rentLabel} per week
        </p>
        <div className="grid grid-cols-2 gap-x-3.5 gap-y-1 text-sm text-primary sm:grid-cols-1 sm:text-xs sm:text-slate-600">
          {RENT_TIERS.map((tier, i) => (
            <div key={tier.label} className="flex items-center gap-2">
              {highContrast ? (
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold text-black"
                  style={{ backgroundColor: tier.contrast }}
                >
                  {i + 1}
                </span>
              ) : (
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-black/10"
                  style={{ backgroundColor: tier.color }}
                />
              )}
              <span>{tier.label}</span>
            </div>
          ))}
          {showStations && stations.length > 0 && (
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-white"
                style={{ backgroundColor: STATION_COLOR }}
              />
              <span>Station / wharf</span>
            </div>
          )}
          {workplace && (
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rotate-45 border-2 border-white"
                style={{ backgroundColor: INK }}
              />
              <span>Workplace</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
