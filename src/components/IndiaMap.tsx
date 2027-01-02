import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoGraticule10, geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, LineString } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import { Flame, Globe, LocateFixed, Lock, Minus, Plus, RotateCcw, Search, X } from 'lucide-react';
import {
  ANDAMAN_COORDS,
  BACKDROP_HIGHWAYS,
  CITIES,
  CITY_MAP,
  CROSS_BORDER_RAIL_LINKS,
  INDIAN_CITIES,
  INDIA_MAINLAND_COORDS,
  INTERNATIONAL_CITIES,
  LAKSHADWEEP_ISLANDS,
  REGION_CENTROIDS,
  SRI_LANKA_COORDS,
  getSeaLaneWaypoints,
} from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { ActiveTrip, City, Contract, GameState, MapMode } from '../types/game';
import { computeRoutePreview } from '../engine/lateGame';
import { getCityOutboundDemand } from '../engine/simulation';
import { getRouteDemand, getRouteDemandStroke } from '../engine/routeDemand';
import { CitySheet } from './CitySheet';
import { RoutePreviewOverlay } from './RoutePreviewOverlay';

interface Props {
  state: GameState;
  selectedCityId: string | null;
  previewContract?: Contract | null;
  onClearPreview?: () => void;
  onDispatchPreview?: (contractId: string) => void;
  onSelectCity: (cityId: string | null) => void;
  onBuyHub: (cityId: string) => void;
  onUpgradeHub: (cityId: string) => void;
  onOpenDispatchForContract: (contractId: string) => void;
  onRelocateVehicle: (vehicleUid: string, destCityId: string) => void;
  onOpenInternational: () => void;
}

type LayerMode = 'all' | 'road' | 'bus' | 'rail' | 'sea' | 'air';

const INDIA_VB = { width: 820, height: 900 };
const WORLD_VB = { width: 1000, height: 540 };

// Build world GeoJSON countries once
const WORLD_TOPOLOGY = worldAtlas as unknown as Topology;
const WORLD_COUNTRIES = feature(
  WORLD_TOPOLOGY,
  WORLD_TOPOLOGY.objects.countries as GeometryCollection
) as unknown as FeatureCollection;

const INDIA_FIT_BOUNDS: LineString = {
  type: 'LineString',
  coordinates: [
    [66.6, 37.6],
    [98.4, 37.6],
    [98.4, 4.8],
    [66.6, 4.8],
  ],
};

const INDIA_PROJ = geoMercator().fitExtent(
  [
    [28, 24],
    [INDIA_VB.width - 28, INDIA_VB.height - 38],
  ],
  INDIA_FIT_BOUNDS
);
const INDIA_GEO_PATH = geoPath(INDIA_PROJ);

const WORLD_PROJ = geoNaturalEarth1().fitExtent(
  [
    [14, 18],
    [WORLD_VB.width - 14, WORLD_VB.height - 18],
  ],
  { type: 'Sphere' }
);
const WORLD_GEO_PATH = geoPath(WORLD_PROJ);

const INDIA_NEIGHBOR_PATHS = WORLD_COUNTRIES.features
  .map((f, idx) => ({
    key: f.id != null ? `in-c-${f.id}-${idx}` : `in-c-idx-${idx}`,
    id: String(f.id ?? ''),
    d: INDIA_GEO_PATH(f) ?? '',
  }))
  .filter((p) => Boolean(p.d));

const WORLD_COUNTRY_PATHS = WORLD_COUNTRIES.features
  .map((f, idx) => ({
    key: f.id != null ? `w-c-${f.id}-${idx}` : `w-c-idx-${idx}`,
    id: String(f.id ?? ''),
    d: WORLD_GEO_PATH(f) ?? '',
  }))
  .filter((p) => Boolean(p.d));

const WORLD_SPHERE_PATH = WORLD_GEO_PATH({ type: 'Sphere' }) ?? '';
const WORLD_GRATICULE_PATH = WORLD_GEO_PATH(geoGraticule10()) ?? '';

function projectLatLonRing(
  coords: [number, number][],
  proj: (lonLat: [number, number]) => [number, number] | null,
  close = true
): string {
  const parts: string[] = [];
  for (let i = 0; i < coords.length; i++) {
    const p = proj([coords[i][1], coords[i][0]]);
    if (!p) continue;
    parts.push(`${parts.length === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
  }
  if (close && parts.length > 0) parts.push('Z');
  return parts.join(' ');
}

const INDIA_MAINLAND_D = projectLatLonRing(INDIA_MAINLAND_COORDS, INDIA_PROJ, true);
const SRI_LANKA_D = projectLatLonRing(SRI_LANKA_COORDS, INDIA_PROJ, true);
const ANDAMAN_DS = ANDAMAN_COORDS.map((ring) => projectLatLonRing(ring, INDIA_PROJ, true));
const LAKSHADWEEP_PROJ = LAKSHADWEEP_ISLANDS.map(([lat, lon, r]) => {
  const p = INDIA_PROJ([lon, lat]) ?? [0, 0];
  return { x: p[0], y: p[1], r };
});

function getInfraLabel(city: City): string {
  const parts: string[] = [];
  if (city.crossBorderRailLink) parts.push('Border Rail');
  else if (city.railHub || city.hasRailHub) parts.push('Rail');
  if (city.isDeepwaterPort) parts.push('Deepwater Port');
  else if (city.isPort) parts.push('Port');
  if (city.isInternationalAirport) parts.push(`Intl Air${city.airportCode ? ` (${city.airportCode})` : ''}`);
  else if (city.hasAirport) parts.push('Airport');
  return parts.join(' · ');
}

function interpolatePolyline(
  pts: [number, number][],
  ratio: number
): { x: number; y: number; angleDeg: number } {
  if (pts.length === 0) return { x: 0, y: 0, angleDeg: 0 };
  if (pts.length === 1) return { x: pts[0][0], y: pts[0][1], angleDeg: 0 };
  const clamped = Math.max(0, Math.min(1, ratio));
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(len);
    total += len;
  }
  if (total < 0.001) return { x: pts[0][0], y: pts[0][1], angleDeg: 0 };
  let target = total * clamped;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const localT = segLens[i] > 0 ? Math.max(0, Math.min(1, target / segLens[i])) : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return {
        x: a[0] + (b[0] - a[0]) * localT,
        y: a[1] + (b[1] - a[1]) * localT,
        angleDeg: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      };
    }
    target -= segLens[i];
  }
  const last = pts[pts.length - 1];
  return { x: last[0], y: last[1], angleDeg: 0 };
}

function sampleGreatCirclePts(
  fromCity: City,
  toCity: City,
  proj: (lonLat: [number, number]) => [number, number] | null,
  steps = 28
): [number, number][] {
  // Spherical interpolation (slerp) for great-circle curve
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(fromCity.lat);
  const lon1 = toRad(fromCity.lon);
  const lat2 = toRad(toCity.lat);
  const lon2 = toRad(toCity.lon);
  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
      )
    );
  if (d < 0.001) {
    const p1 = proj([fromCity.lon, fromCity.lat]);
    const p2 = proj([toCity.lon, toCity.lat]);
    return p1 && p2 ? [p1, p2] : [];
  }
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = toDeg(Math.atan2(y, x));
    const p = proj([lon, lat]);
    if (p) out.push(p);
  }
  return out;
}

function TripMarker({
  trip,
  angleDeg,
  invScale,
  strokeColor,
  titleText,
}: {
  trip: ActiveTrip;
  angleDeg: number;
  invScale: number;
  strokeColor: string;
  titleText: string;
}) {
  const s = invScale;
  if (
    trip.phase === 'loading' ||
    trip.phase === 'unloading' ||
    trip.phase === 'charging' ||
    trip.phase === 'resting'
  ) {
    return (
      <g transform={`scale(${s})`}>
        <circle r="6" fill="#080E17" stroke={strokeColor} strokeWidth="2" />
        <circle r="2.2" fill={strokeColor} />
        <title>{titleText}</title>
      </g>
    );
  }
  if (trip.mode === 'air') {
    return (
      <g transform={`rotate(${angleDeg}) scale(${s})`}>
        <path
          d="M9 0 L3 -2 L-2 -8.5 L-4.5 -8.5 L-1.5 -1.8 L-7 -1.5 L-9.5 -4.5 L-11 -4.5 L-9.5 0 L-11 4.5 L-9.5 4.5 L-7 1.5 L-1.5 1.8 L-4.5 8.5 L-2 8.5 L3 2 Z"
          fill={strokeColor}
          stroke="#080E17"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <title>{titleText}</title>
      </g>
    );
  }
  if (trip.mode === 'sea') {
    return (
      <g transform={`rotate(${angleDeg}) scale(${s})`}>
        <path
          d="M9 0 L4 -4.5 L-7.5 -4 L-7.5 4 L4 4.5 Z"
          fill="#080E17"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <rect x="-4.5" y="-2.2" width="5" height="4.4" rx="0.6" fill={strokeColor} />
        <title>{titleText}</title>
      </g>
    );
  }
  if (trip.mode === 'rail') {
    return (
      <g transform={`rotate(${angleDeg}) scale(${s})`}>
        <rect
          x="-9"
          y="-3.8"
          width="18"
          height="7.6"
          rx="1.8"
          fill="#080E17"
          stroke={strokeColor}
          strokeWidth="1.8"
        />
        <line x1="-2.5" y1="-3.5" x2="-2.5" y2="3.5" stroke={strokeColor} strokeWidth="1.2" />
        <line x1="3.5" y1="-3.5" x2="3.5" y2="3.5" stroke={strokeColor} strokeWidth="1.2" />
        <circle cx="6.2" cy="0" r="1.2" fill={strokeColor} />
        <title>{titleText}</title>
      </g>
    );
  }
  if (trip.kind === 'passenger') {
    return (
      <g transform={`rotate(${angleDeg}) scale(${s})`}>
        <rect
          x="-7.5"
          y="-4"
          width="15"
          height="8"
          rx="3"
          fill="#080E17"
          stroke={strokeColor}
          strokeWidth="1.8"
        />
        <rect x="2.2" y="-2.3" width="3" height="4.6" rx="0.6" fill={strokeColor} />
        <line x1="-4.5" y1="-2" x2="-0.5" y2="-2" stroke={strokeColor} strokeWidth="1" />
        <line x1="-4.5" y1="2" x2="-0.5" y2="2" stroke={strokeColor} strokeWidth="1" />
        <title>{titleText}</title>
      </g>
    );
  }
  return (
    <g transform={`rotate(${angleDeg}) scale(${s})`}>
      <rect
        x="-7.5"
        y="-3.8"
        width="10"
        height="7.6"
        rx="1.2"
        fill={strokeColor}
        stroke="#080E17"
        strokeWidth="1.2"
      />
      <rect
        x="2.8"
        y="-3.1"
        width="4.5"
        height="6.2"
        rx="1.2"
        fill="#080E17"
        stroke={strokeColor}
        strokeWidth="1.5"
      />
      <title>{titleText}</title>
    </g>
  );
}

const PREVIEW_GLOBAL_ARCS: [string, string, 'air' | 'sea'][] = [
  ['mumbai', 'dubai', 'air'],
  ['delhi', 'frankfurt', 'air'],
  ['delhi', 'london', 'air'],
  ['bengaluru', 'singapore', 'air'],
  ['chennai', 'tokyo', 'air'],
  ['mumbai', 'new_york', 'air'],
  ['navi_mumbai', 'rotterdam', 'sea'],
  ['chennai', 'singapore', 'sea'],
  ['mundra', 'dubai', 'sea'],
  ['kochi', 'durban', 'sea'],
];

export function IndiaMap({
  state,
  selectedCityId,
  onSelectCity,
  onBuyHub,
  onUpgradeHub,
  onOpenDispatchForContract,
  onRelocateVehicle,
  onOpenInternational,
  previewContract,
  onClearPreview,
  onDispatchPreview,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapMode, setMapMode] = useState<MapMode>('india');
  const [view, setView] = useState<{ zoom: number; pan: { x: number; y: number } }>({
    zoom: 1.04,
    pan: { x: 0, y: 0 },
  });
  const zoom = view.zoom;
  const pan = view.pan;
  const [hoveredCityId, setHoveredCityId] = useState<string | null>(null);
  const [showAllLabels, setShowAllLabels] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [layer, setLayer] = useState<LayerMode>('all');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const previewData = useMemo(
    () => (previewContract ? computeRoutePreview(state, previewContract) : null),
    [previewContract, state]
  );

  useEffect(() => {
    if (!previewContract) return;
    const orig = CITY_MAP[previewContract.originCityId];
    const dest = CITY_MAP[previewContract.destinationCityId];
    if (!orig || !dest) return;
    const needsWorld = Boolean(orig.isInternational || dest.isInternational);
    if (needsWorld && mapMode !== 'world') {
      setMapMode('world');
      setView({ zoom: 1.05, pan: { x: 0, y: 0 } });
    } else if (!needsWorld && mapMode !== 'india') {
      setMapMode('india');
      setView({ zoom: 1.15, pan: { x: 0, y: 0 } });
    }
  }, [previewContract?.id]);

  const intlUnlocked =
    state.international.unlockedModes.air ||
    state.international.unlockedModes.sea ||
    state.international.unlockedModes.rail;

  const activeVB = mapMode === 'india' ? INDIA_VB : WORLD_VB;
  const activeProj = mapMode === 'india' ? INDIA_PROJ : WORLD_PROJ;

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    startMidX: number;
    startMidY: number;
  }>({
    active: false,
    startDist: 0,
    startZoom: 1,
    startPanX: 0,
    startPanY: 0,
    startMidX: 0,
    startMidY: 0,
  });

  const cityPoints = useMemo(() => {
    const out: Record<string, { x: number; y: number }> = {};
    for (const c of CITIES) {
      const p = activeProj([c.lon, c.lat]);
      if (p) out[c.id] = { x: p[0], y: p[1] };
    }
    return out;
  }, [activeProj]);

  const hubByCity = useMemo(() => {
    return Object.fromEntries(state.hubs.map((h) => [h.cityId, h]));
  }, [state.hubs]);

  const idleCountByCity = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of state.vehicles) {
      if (v.status === 'idle') {
        map[v.currentCityId] = (map[v.currentCityId] ?? 0) + 1;
      }
    }
    return map;
  }, [state.vehicles]);

  const outboundByCity = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of state.contracts) {
      map[c.originCityId] = (map[c.originCityId] ?? 0) + 1;
    }
    return map;
  }, [state.contracts]);

  const visibleCities = useMemo(() => {
    const baseList =
      mapMode === 'india'
        ? INDIAN_CITIES
        : [
            ...INTERNATIONAL_CITIES,
            ...INDIAN_CITIES.filter((c) => c.isTier1Gateway || hubByCity[c.id] || c.isBorderRailHub),
          ];

    return baseList.filter((c) => {
      if (hubByCity[c.id] || c.id === selectedCityId) return true;
      // Keep compatible cities visible even at lower zoom when a mode filter is active; gently dim incompatible dots instead of hiding them
      if (layer === 'all' && mapMode === 'india' && c.tier === 3 && zoom < 1.85) return false;
      return true;
    });
  }, [mapMode, hubByCity, selectedCityId, layer, zoom]);

  const isCityCompatibleWithLayer = useCallback(
    (c: City, mode: LayerMode): boolean => {
      if (mode === 'all') return true;
      if (mode === 'rail') return Boolean(c.railHub || c.hasRailHub || c.crossBorderRailLink);
      if (mode === 'sea') return Boolean(c.isPort || c.isDeepwaterPort);
      if (mode === 'air') return Boolean(c.hasAirport || c.isInternationalAirport);
      if (mode === 'bus') return !c.isInternational && !c.isIsland;
      return !c.isInternational && !c.isIsland; // road / trucks
    },
    []
  );

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.industries.some((i) => i.toLowerCase().includes(q)) ||
        (q === 'port' && c.isPort) ||
        (q === 'airport' && c.hasAirport) ||
        (q === 'rail' && (c.hasRailHub || c.railHub))
    ).slice(0, 8);
  }, [search]);

  const clampZoom = useCallback((z: number) => Math.max(0.85, Math.min(6.0, Number(z.toFixed(2)))), []);

  const clampPanForZoom = useCallback(
    (x: number, y: number, targetZoom: number, mode: MapMode = mapMode) => {
      const vb = mode === 'india' ? INDIA_VB : WORLD_VB;
      const box = containerRef.current?.getBoundingClientRect();
      if (!box || box.width === 0 || box.height === 0) {
        const fallback = Math.max(600, Math.round(620 * targetZoom));
        return {
          x: Math.max(-fallback, Math.min(fallback, x)),
          y: Math.max(-fallback, Math.min(fallback, y)),
        };
      }
      const fitScale = Math.min(box.width / vb.width, box.height / vb.height);
      const renderedW = vb.width * fitScale * targetZoom;
      const renderedH = vb.height * fitScale * targetZoom;
      const marginX = Math.max(120, box.width * 0.22);
      const marginY = Math.max(180, box.height * 0.3);
      const maxX = Math.max(180, renderedW / 2 + marginX - box.width * 0.12);
      const maxY = Math.max(220, renderedH / 2 + marginY - box.height * 0.12);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    [mapMode]
  );

  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const box = containerRef.current?.getBoundingClientRect();
      setView((prev) => {
        const nextZoom = clampZoom(prev.zoom * factor);
        if (nextZoom === prev.zoom) return prev;
        const ratio = nextZoom / prev.zoom;
        let ax = 0;
        let ay = 0;
        if (box && clientX != null && clientY != null) {
          ax = clientX - (box.left + box.width / 2);
          ay = clientY - (box.top + box.height / 2);
        }
        const rawX = ax - (ax - prev.pan.x) * ratio;
        const rawY = ay - (ay - prev.pan.y) * ratio;
        return {
          zoom: nextZoom,
          pan: clampPanForZoom(rawX, rawY, nextZoom),
        };
      });
    },
    [clampZoom, clampPanForZoom]
  );

  const zoomAtRef = useRef(zoomAt);
  zoomAtRef.current = zoomAt;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      zoomAtRef.current(factor, e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, []);

  const handleSwitchMode = (mode: MapMode) => {
    setMapMode(mode);
    setView({ zoom: mode === 'india' ? 1.04 : 1.0, pan: { x: 0, y: 0 } });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    setView((prev) => ({
      zoom: prev.zoom,
      pan: clampPanForZoom(dragRef.current.origX + dx, dragRef.current.origY + dy, prev.zoom),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = {
        active: true,
        startDist: Math.hypot(dx, dy),
        startZoom: zoom,
        startPanX: pan.x,
        startPanY: pan.y,
        startMidX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        startMidY: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      };
      dragRef.current.active = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current.active) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchRef.current.startDist > 0) {
        const nextZoom = clampZoom(pinchRef.current.startZoom * (dist / pinchRef.current.startDist));
        const ratio = nextZoom / pinchRef.current.startZoom;
        const box = containerRef.current?.getBoundingClientRect();
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const ax = box ? pinchRef.current.startMidX - (box.left + box.width / 2) : 0;
        const ay = box ? pinchRef.current.startMidY - (box.top + box.height / 2) : 0;
        const rawX = ax - (ax - pinchRef.current.startPanX) * ratio + (midX - pinchRef.current.startMidX);
        const rawY = ay - (ay - pinchRef.current.startPanY) * ratio + (midY - pinchRef.current.startMidY);
        setView({ zoom: nextZoom, pan: clampPanForZoom(rawX, rawY, nextZoom) });
      }
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current.active = false;
  };

  const focusCity = (cityId: string, targetZoom = 2.4) => {
    const city = CITY_MAP[cityId];
    if (!city) return;
    const nextMode: MapMode = city.isInternational ? 'world' : 'india';
    const proj = nextMode === 'india' ? INDIA_PROJ : WORLD_PROJ;
    const vb = nextMode === 'india' ? INDIA_VB : WORLD_VB;
    const projected = proj([city.lon, city.lat]);
    const box = containerRef.current?.getBoundingClientRect();
    if (!projected || !box) return;
    if (nextMode !== mapMode) setMapMode(nextMode);
    const clampedZ = clampZoom(targetZoom);
    const scaleX = box.width / vb.width;
    const scaleY = box.height / vb.height;
    const fitScale = Math.min(scaleX, scaleY);
    const mobileLift = window.innerWidth < 1024 ? -box.height * 0.16 : 0;
    const offsetX = (vb.width / 2 - projected[0]) * fitScale * clampedZ;
    const offsetY = (vb.height / 2 - projected[1]) * fitScale * clampedZ + mobileLift;
    setView({
      zoom: clampedZ,
      pan: clampPanForZoom(offsetX, offsetY, clampedZ, nextMode),
    });
  };

  const resetView = () => {
    setView({ zoom: mapMode === 'india' ? 1.04 : 1.0, pan: { x: 0, y: 0 } });
  };

  const shouldShowLabel = (city: City) => {
    if (city.id === selectedCityId || city.id === hoveredCityId) return true;
    if (hubByCity[city.id]) return true;
    if (showAllLabels) return true;
    if (mapMode === 'world') {
      if (city.isInternational && (city.tier === 1 || zoom >= 1.45)) return true;
      if (city.isTier1Gateway) return true;
      return false;
    }
    if (layer === 'sea' && city.isPort) return true;
    if (layer === 'air' && city.hasAirport) return true;
    if (city.tier === 1) return true;
    if (city.id === 'port_blair' || city.id === 'kavaratti') return true;
    if (city.tier === 2 && zoom >= 1.55) return true;
    if (city.tier === 3 && zoom >= 2.45) return true;
    return false;
  };

  const selectedCity = selectedCityId ? CITY_MAP[selectedCityId] : null;
  const hoveredCity = hoveredCityId ? CITY_MAP[hoveredCityId] : null;
  const hoveredInfra = hoveredCity ? getInfraLabel(hoveredCity) : '';
  const invScale = 1 / Math.max(1, Math.pow(zoom, 0.72));

  const getDotColor = (city: City, isHovered: boolean, isSelected: boolean) => {
    if (isHovered || isSelected) return '#F8FAFC';
    if (city.isInternational) return '#38BDF8';
    if (layer === 'rail' && (city.railHub || city.hasRailHub || city.crossBorderRailLink)) return '#A78BFA';
    if (layer === 'sea' && (city.isPort || city.isDeepwaterPort)) return '#22D3EE';
    if (layer === 'air' && (city.hasAirport || city.isInternationalAirport)) return '#38BDF8';
    if (layer === 'bus' && !city.isIsland && !city.isInternational) return '#10B981';
    if (layer === 'road' && !city.isIsland && !city.isInternational) return '#F59E0B';
    return city.tier === 1 ? '#CBD5E1' : city.tier === 2 ? '#94A3B8' : '#55657D';
  };

  return (
    <div className="relative flex flex-col lg:flex-row h-map-shell bg-[#080E17] overflow-hidden">
      {/* Map Canvas */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(22, 36, 56, 0.56) 0%, rgba(8, 14, 23, 0.98) 74%)',
          }}
        />

        {/* Top-left Map Mode Toggle + Search + Mode Filters */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100vw-4.5rem)] sm:max-w-lg">
          <div className="flex flex-wrap items-center gap-2">
            {/* India | World Switch */}
            <div className="flex items-center p-0.5 rounded-xl bg-[#0D1420]/95 backdrop-blur-sm border border-slate-700/80 shrink-0">
              <button
                type="button"
                onClick={() => handleSwitchMode('india')}
                className={`h-8 px-3 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  mapMode === 'india' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                India
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('world')}
                className={`h-8 px-3 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  mapMode === 'world' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {!intlUnlocked && <Lock className="w-3 h-3 opacity-80" />}
                <Globe className="w-3 h-3" />
                World
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder={`Search ${CITIES.length} hubs...`}
                className="w-44 sm:w-56 h-9 pl-8 pr-7 rounded-xl bg-[#0D1420]/95 backdrop-blur-sm border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSearchOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {searchOpen && searchResults.length > 0 && (
                <div className="absolute top-10 left-0 right-0 rounded-xl bg-[#0D1420]/98 backdrop-blur-md border border-slate-700 shadow-2xl overflow-hidden divide-y divide-slate-800/70 min-w-[240px]">
                  {searchResults.map((c) => {
                    const infra = getInfraLabel(c);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          focusCity(c.id, c.isInternational ? 2.2 : 2.6);
                          onSelectCity(c.id);
                          setSearch('');
                          setSearchOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-slate-800/80 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">{c.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {c.isInternational ? c.country : c.state}
                            {infra ? ` · ${infra}` : ` · ${c.industries[0]}`}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono-num text-amber-400 shrink-0">
                          {c.isInternational ? 'INTL' : `T${c.tier}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-0.5 bg-[#0D1420]/90 backdrop-blur-sm border border-slate-800 rounded-lg p-0.5 w-fit overflow-x-auto max-w-full no-scrollbar">
            {[
              { id: 'all' as LayerMode, label: 'All' },
              { id: 'road' as LayerMode, label: 'Road / Trucks' },
              { id: 'bus' as LayerMode, label: 'Buses' },
              { id: 'rail' as LayerMode, label: 'Rail' },
              { id: 'sea' as LayerMode, label: 'Sea' },
              { id: 'air' as LayerMode, label: 'Air' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayer(item.id)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  layer === item.id ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Locked World Map Preview Banner */}
        {mapMode === 'world' && !intlUnlocked && (
          <div className="absolute top-28 sm:top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2.5 rounded-xl bg-[#0D1420]/95 backdrop-blur-md border border-sky-500/40 shadow-2xl flex items-center gap-3 max-w-[92vw]">
            <Lock className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="text-xs text-slate-200 leading-snug">
              <span className="font-semibold text-white">International Division Locked</span>
              <span className="hidden sm:inline text-slate-400"> · Previewing projected global trade corridors.</span>
            </div>
            <button
              type="button"
              onClick={onOpenInternational}
              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Readiness Checklist
            </button>
          </div>
        )}

        {/* Zoom & Map Controls */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => zoomAt(1.28)}
            aria-label="Zoom in"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl bg-[#111827]/95 border border-slate-700/80 text-slate-200 hover:text-amber-400 hover:border-amber-500/50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomAt(0.78)}
            aria-label="Zoom out"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl bg-[#111827]/95 border border-slate-700/80 text-slate-200 hover:text-amber-400 hover:border-amber-500/50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => focusCity(state.hqCityId, 2.2)}
            aria-label="Focus HQ"
            title="Focus HQ"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl bg-[#111827]/95 border border-slate-700/80 text-amber-400 hover:bg-amber-500/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset map view"
            title="Reset View"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl bg-[#111827]/95 border border-slate-700/80 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="text-[10px] font-mono-num text-center text-slate-400 pt-0.5 pointer-events-none">
            {zoom.toFixed(1)}×
          </div>
        </div>

        {/* Bottom-left Legend & Label Toggle */}
        <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllLabels((v) => !v)}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
              showAllLabels
                ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                : 'bg-[#111827]/90 border-slate-700/80 text-slate-300 hover:text-white'
            }`}
          >
            {showAllLabels ? 'Smart Labels' : 'All Labels'}
          </button>
          <button
            type="button"
            onClick={() => setShowHeatmap((v) => !v)}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showHeatmap
                ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                : 'bg-[#111827]/90 border-slate-700/80 text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Demand Heatmap
          </button>
          <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0D1420]/90 backdrop-blur-sm border border-slate-800 text-[11px] text-slate-300 pointer-events-none">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" />Road</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />Bus</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-violet-400" />Rail</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400" />Sea</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-400" />Air</span>
          </div>
          {mapMode === 'india' && zoom < 1.85 && layer === 'all' && (
            <span className="hidden sm:inline text-[11px] text-slate-500 pointer-events-none">
              Zoom in to reveal Tier 3 hubs
            </span>
          )}
        </div>

        {/* Desktop Hover Readout */}
        {hoveredCity && hoveredCity.id !== selectedCityId && (
          <div className="hidden md:block absolute bottom-3 right-3 z-20 px-3.5 py-2.5 rounded-xl bg-[#111827]/95 border border-slate-700/80 backdrop-blur-md text-xs pointer-events-none shadow-xl min-w-[210px]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display font-semibold text-white">{hoveredCity.name}</span>
              <span className="font-mono-num text-[10px] text-amber-400">
                {hoveredCity.isInternational ? 'INTL' : `T${hoveredCity.tier}`}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {hoveredCity.isInternational ? hoveredCity.country : hoveredCity.state} · {hoveredCity.industries[0]}
            </div>
            {hoveredInfra && (
              <div className="text-[11px] text-sky-400 mt-0.5 font-medium">{hoveredInfra}</div>
            )}
            <div className="text-[11px] font-mono-num text-slate-300 mt-1">
              Demand {hoveredCity.demandScore} · {outboundByCity[hoveredCity.id] ?? 0} loads
              {hubByCity[hoveredCity.id] ? ` · Hub L${hubByCity[hoveredCity.id].level}` : ''}
            </div>
          </div>
        )}

        {/* Active events banner on map */}
        {!hoveredCity && state.worldEvents.length > 0 && (
          <div className="hidden sm:flex absolute bottom-3 right-3 z-20 max-w-xs flex-col gap-1 pointer-events-none">
            {state.worldEvents.slice(0, 2).map((ev) => (
              <div
                key={ev.id}
                className="px-3 py-1.5 rounded-lg bg-[#111827]/90 border border-slate-800 text-xs text-slate-300 backdrop-blur-sm"
              >
                <span className={ev.type === 'festival' ? 'text-emerald-400 font-medium' : ev.type === 'monsoon' || ev.type === 'airspace_hold' ? 'text-sky-400 font-medium' : 'text-amber-400 font-medium'}>
                  {ev.title}
                </span>
                {ev.region ? ` · ${ev.region}` : ''}
              </div>
            ))}
          </div>
        )}

        {/* Projected SVG Map Surface */}
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition:
              dragRef.current.active || pinchRef.current.active
                ? 'none'
                : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <svg
            viewBox={`0 0 ${activeVB.width} ${activeVB.height}`}
            className="w-full h-full max-w-full max-h-full overflow-visible"
            role="img"
            aria-label={
              mapMode === 'india'
                ? `Projected GeoJSON Map of India showing ${INDIAN_CITIES.length} cities and live routes`
                : 'Projected World Trade Map showing global air, maritime, and cross-border rail corridors'
            }
          >
            <defs>
              <linearGradient id="indiaFillProj" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#19283D" />
                <stop offset="55%" stopColor="#121D2E" />
                <stop offset="100%" stopColor="#0E1725" />
              </linearGradient>
              <filter id="hqGlowProj" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {mapMode === 'india' ? (
              <>
                {/* Subtle neighboring countries from world-atlas TopoJSON */}
                <g fill="#0C1420" stroke="#1E2C40" strokeWidth="0.7" pointerEvents="none">
                  {INDIA_NEIGHBOR_PATHS.filter((p) => p.id !== '356' && p.id !== '144').map((p) => (
                    <path key={p.key} d={p.d} />
                  ))}
                </g>

                {/* Graticule lines projected via d3-geo */}
                <g stroke="#1E293B" strokeWidth="0.55" strokeOpacity="0.45" pointerEvents="none">
                  {[10, 15, 20, 25, 30, 35].map((lat) => {
                    const p1 = INDIA_PROJ([66.6, lat]);
                    const p2 = INDIA_PROJ([98.4, lat]);
                    return p1 && p2 ? <line key={`lat-${lat}`} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} /> : null;
                  })}
                  {[70, 75, 80, 85, 90, 95].map((lon) => {
                    const p1 = INDIA_PROJ([lon, 37.6]);
                    const p2 = INDIA_PROJ([lon, 5.5]);
                    return p1 && p2 ? <line key={`lon-${lon}`} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} /> : null;
                  })}
                </g>

                {/* Projected Sri Lanka */}
                <path d={SRI_LANKA_D} fill="#0E1725" stroke="#283A52" strokeWidth="1" />

                {/* Accurate projected India mainland (J&K, Ladakh, Kutch, Saurashtra, NE) */}
                <path
                  d={INDIA_MAINLAND_D}
                  fill="url(#indiaFillProj)"
                  stroke="#405A7A"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />

                {/* Andaman & Nicobar Islands */}
                <g>
                  {ANDAMAN_DS.map((d, i) => (
                    <path key={i} d={d} fill="#162438" stroke="#3A5373" strokeWidth="0.9" />
                  ))}
                </g>

                {/* Lakshadweep Islands */}
                <g>
                  {LAKSHADWEEP_PROJ.map((dot, i) => (
                    <circle key={`lk-${i}`} cx={dot.x} cy={dot.y} r={dot.r} fill="#1F3350" stroke="#4D6A8F" strokeWidth="0.7" />
                  ))}
                </g>

                {/* Dynamic Event Region Overlays */}
                <g pointerEvents="none">
                  {state.worldEvents.map((ev) => {
                    if (!ev.region || (ev.type !== 'monsoon' && ev.type !== 'festival')) return null;
                    const center = REGION_CENTROIDS[ev.region];
                    if (!center) return null;
                    const pt = INDIA_PROJ([center.lon, center.lat]);
                    if (!pt) return null;
                    const fill = ev.type === 'monsoon' ? '#38BDF8' : '#10B981';
                    return (
                      <circle
                        key={`zone-${ev.id}`}
                        cx={pt[0]}
                        cy={pt[1]}
                        r={center.radius}
                        fill={fill}
                        fillOpacity="0.06"
                        stroke={fill}
                        strokeOpacity="0.25"
                        strokeDasharray="6 6"
                        strokeWidth={1.2 * invScale}
                      />
                    );
                  })}
                </g>

                {/* Connected National & Regional Highway Network */}
                <g
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                  opacity={layer === 'sea' || layer === 'air' || layer === 'rail' ? 0.2 : layer === 'road' || layer === 'bus' ? 1 : 0.85}
                >
                  {/* Secondary Regional & Feeder Highways */}
                  <g
                    stroke={layer === 'bus' ? '#1E5E4F' : layer === 'road' ? '#4F6D91' : '#314A68'}
                    strokeWidth={(layer === 'road' || layer === 'bus' ? 1.25 : 0.9) * invScale}
                    strokeOpacity={layer === 'road' || layer === 'bus' ? 0.82 : 0.58}
                  >
                    {BACKDROP_HIGHWAYS.filter((hw) => hw.tier === 'secondary').map((hw) => {
                      const d = hw.points
                        .map((id, idx) => {
                          const p = cityPoints[id];
                          return p ? `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}` : '';
                        })
                        .filter(Boolean)
                        .join(' ');
                      return d ? <path key={hw.name} d={d} /> : null;
                    })}
                  </g>
                  {/* Primary National Highways & Expressways */}
                  <g
                    stroke={layer === 'bus' ? '#10B981' : layer === 'road' ? '#F59E0B' : '#45668C'}
                    strokeWidth={(layer === 'road' || layer === 'bus' ? 1.85 : 1.35) * invScale}
                    strokeOpacity={layer === 'road' || layer === 'bus' ? 0.72 : 0.78}
                  >
                    {BACKDROP_HIGHWAYS.filter((hw) => hw.tier !== 'secondary').map((hw) => {
                      const d = hw.points
                        .map((id, idx) => {
                          const p = cityPoints[id];
                          return p ? `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}` : '';
                        })
                        .filter(Boolean)
                        .join(' ');
                      return d ? <path key={hw.name} d={d} /> : null;
                    })}
                  </g>
                </g>

                {/* Subtle marine labels */}
                <g fill="#334155" fontSize="10" fontFamily="Outfit, sans-serif" letterSpacing="1.8" textAnchor="middle" opacity="0.62" pointerEvents="none">
                  <text x={INDIA_PROJ([70.4, 14.5])?.[0] ?? 150} y={INDIA_PROJ([70.4, 14.5])?.[1] ?? 650}>ARABIAN SEA</text>
                  <text x={INDIA_PROJ([88.5, 14.5])?.[0] ?? 580} y={INDIA_PROJ([88.5, 14.5])?.[1] ?? 650}>BAY OF BENGAL</text>
                  <text x={INDIA_PROJ([72.6, 8.2])?.[0] ?? 150} y={INDIA_PROJ([72.6, 8.2])?.[1] ?? 760} fontSize="7.5">LAKSHADWEEP</text>
                  <text x={INDIA_PROJ([93.1, 10.6])?.[0] ?? 680} y={INDIA_PROJ([93.1, 10.6])?.[1] ?? 800} fontSize="7.5">ANDAMAN &amp; NICOBAR</text>
                </g>
              </>
            ) : (
              <>
                {/* World Map Sphere & Graticule */}
                <path d={WORLD_SPHERE_PATH} fill="#08101C" stroke="#1E2C40" strokeWidth="1" />
                <path d={WORLD_GRATICULE_PATH} fill="none" stroke="#152236" strokeWidth="0.5" />

                {/* All 177 countries from world-atlas */}
                <g stroke="#24344B" strokeWidth="0.55">
                  {WORLD_COUNTRY_PATHS.map((c) => (
                    <path
                      key={c.key}
                      d={c.d}
                      fill={c.id === '356' ? '#1E314A' : '#111B2B'}
                      stroke={c.id === '356' ? '#F59E0B' : '#24344B'}
                      strokeWidth={c.id === '356' ? 0.9 : 0.45}
                    />
                  ))}
                </g>

                {/* Reference Great-Circle Air & Sea Corridors */}
                <g fill="none" pointerEvents="none">
                  {PREVIEW_GLOBAL_ARCS.map(([fromId, toId, mode]) => {
                    const a = CITY_MAP[fromId];
                    const b = CITY_MAP[toId];
                    if (!a || !b) return null;
                    if (layer !== 'all' && layer !== mode) return null;
                    const pts =
                      mode === 'sea'
                        ? getSeaLaneWaypoints(fromId, toId)
                            .map(([lat, lon]) => WORLD_PROJ([lon, lat]))
                            .filter((p): p is [number, number] => Boolean(p))
                        : sampleGreatCirclePts(a, b, WORLD_PROJ, 28);
                    if (pts.length < 2) return null;
                    const d = pts
                      .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
                      .join(' ');
                    return (
                      <path
                        key={`ref-${fromId}-${toId}-${mode}`}
                        d={d}
                        stroke={mode === 'air' ? '#38BDF8' : '#22D3EE'}
                        strokeWidth={0.9 * invScale}
                        strokeOpacity={intlUnlocked ? 0.25 : 0.16}
                        strokeDasharray={mode === 'air' ? '3 4' : '5 4'}
                      />
                    );
                  })}
                </g>
              </>
            )}

            {/* Cross-Border Rail Links */}
            {(layer === 'all' || layer === 'rail') && (
              <g fill="none" stroke="#A78BFA" strokeOpacity={mapMode === 'world' ? 0.5 : 0.4} strokeWidth={1.3 * invScale} strokeDasharray="3 3" pointerEvents="none">
                {CROSS_BORDER_RAIL_LINKS.map(([fromId, toId]) => {
                  const a = cityPoints[fromId];
                  const b = cityPoints[toId];
                  if (!a || !b) return null;
                  return <line key={`xrail-${fromId}-${toId}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
                })}
              </g>
            )}

            {/* Active Trips (Curved great-circle for Air, Sea-lane waypoints for Sea) */}
            <g>
              {state.activeTrips.map((trip) => {
                // Filter active transit lines & moving icons strictly by selected mode filter
                if (layer !== 'all') {
                  if (layer === 'bus' && !(trip.mode === 'road' && trip.kind === 'passenger')) return null;
                  if (layer === 'road' && !(trip.mode === 'road' && trip.kind !== 'passenger')) return null;
                  if ((layer === 'rail' || layer === 'sea' || layer === 'air') && trip.mode !== layer) return null;
                }
                const origCity = CITY_MAP[trip.originCityId];
                const destCity = CITY_MAP[trip.destinationCityId];
                if (!origCity || !destCity) return null;
                if (mapMode === 'india' && (origCity.isInternational || destCity.isInternational)) return null;

                let pts: [number, number][] = [];
                if (trip.mode === 'air') {
                  pts = sampleGreatCirclePts(origCity, destCity, activeProj, 24);
                } else if (trip.mode === 'sea') {
                  const wps =
                    trip.waypoints && trip.waypoints.length >= 2
                      ? trip.waypoints
                      : getSeaLaneWaypoints(trip.originCityId, trip.destinationCityId);
                  pts = wps
                    .map(([lat, lon]) => activeProj([lon, lat]))
                    .filter((p): p is [number, number] => Boolean(p));
                } else {
                  const a = cityPoints[trip.originCityId];
                  const b = cityPoints[trip.destinationCityId];
                  if (a && b) pts = [[a.x, a.y], [b.x, b.y]];
                }
                if (pts.length < 2) return null;

                const isTurnaround =
                  trip.phase === 'loading' ||
                  trip.phase === 'unloading' ||
                  trip.phase === 'charging' ||
                  trip.phase === 'resting';
                const rawRatio = isTurnaround
                  ? trip.phase === 'loading'
                    ? 0
                    : 1
                  : Math.min(1, Math.max(0, trip.progressKm / Math.max(1, trip.distanceKm)));
                const ratio =
                  state.activeTrips.length >= 16 ? Math.round(rawRatio * 100) / 100 : rawRatio;
                const pos = interpolatePolyline(pts, ratio);

                const routeDemand = getRouteDemand({
                  originCityId: trip.cargoOriginCityId ?? trip.originCityId,
                  destCityId: trip.cargoDestinationCityId ?? trip.destinationCityId,
                  mode: trip.mode,
                  kind: trip.kind === 'reposition' ? undefined : trip.kind,
                  simHours: state.simHours,
                  worldEvents: state.worldEvents,
                  activeTrips: state.activeTrips,
                  hubs: state.hubs,
                });
                const demandLevel = trip.routeDemandLevel ?? routeDemand.level;
                const demandStroke = getRouteDemandStroke(demandLevel);

                const strokeColor = trip.breakdownPaused
                  ? '#EF4444'
                  : trip.phase === 'charging'
                  ? '#34D399'
                  : trip.phase === 'resting'
                  ? '#818CF8'
                  : trip.phase === 'loading' || trip.phase === 'unloading'
                  ? '#FBBF24'
                  : trip.phase === 'pickup'
                  ? '#38BDF8'
                  : trip.phase === 'returning_empty'
                  ? '#94A3B8'
                  : trip.mode === 'air'
                  ? '#38BDF8'
                  : trip.mode === 'sea'
                  ? '#22D3EE'
                  : trip.mode === 'rail'
                  ? '#A78BFA'
                  : trip.kind === 'passenger'
                  ? '#10B981'
                  : '#F59E0B';

                const d = pts
                  .map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
                  .join(' ');
                const vehicle = state.vehicles.find((v) => v.uid === trip.vehicleUid);
                const spec = vehicle ? VEHICLE_MAP[vehicle.catalogId] : null;
                const titleText = `${spec?.name ?? 'Vehicle'} (${trip.phase.replace(/_/g, ' ')}) · ${demandLevel} ${routeDemand.multiplier.toFixed(1)}× · ${Math.round(rawRatio * 100)}% → ${destCity.name}`;

                return (
                  <g key={trip.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={(demandLevel === 'Surge' ? 4.6 : demandLevel === 'High' ? 3.2 : 2.0) * invScale}
                      strokeOpacity={demandStroke.glowOpacity}
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={2.0 * demandStroke.widthMult * invScale}
                      strokeDasharray={`${trip.mode === 'air' ? 4 * invScale : 6 * invScale} ${5 * invScale}`}
                      className="animate-route-dash"
                    />
                    <g
                      transform={`translate(${pos.x}, ${pos.y})`}
                      style={{ transition: 'transform 250ms linear' }}
                    >
                      <TripMarker
                        trip={trip}
                        angleDeg={pos.angleDeg}
                        invScale={invScale}
                        strokeColor={strokeColor}
                        titleText={titleText}
                      />
                    </g>
                  </g>
                );
              })}
            </g>

            {/* Previewed Route Highlight */}
            {previewContract && (() => {
              const origCity = CITY_MAP[previewContract.originCityId];
              const destCity = CITY_MAP[previewContract.destinationCityId];
              if (!origCity || !destCity) return null;
              let pts: [number, number][] = [];
              if (previewContract.mode === 'air') {
                pts = sampleGreatCirclePts(origCity, destCity, activeProj, 28);
              } else if (previewContract.mode === 'sea') {
                pts = getSeaLaneWaypoints(origCity.id, destCity.id)
                  .map(([lat, lon]) => activeProj([lon, lat]))
                  .filter((p): p is [number, number] => Boolean(p));
              } else {
                const a = cityPoints[origCity.id];
                const b = cityPoints[destCity.id];
                if (a && b) pts = [[a.x, a.y], [b.x, b.y]];
              }
              if (pts.length < 2) return null;
              const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
              const start = pts[0];
              const end = pts[pts.length - 1];
              return (
                <g pointerEvents="none">
                  <path d={d} fill="none" stroke="#F59E0B" strokeWidth={5.5 * invScale} strokeOpacity="0.28" strokeLinecap="round" />
                  <path
                    d={d}
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth={2.6 * invScale}
                    strokeDasharray={`${6 * invScale} ${4 * invScale}`}
                    className="animate-route-dash"
                    strokeLinecap="round"
                  />
                  <circle cx={start[0]} cy={start[1]} r={6 * invScale} fill="#10B981" stroke="#0B111A" strokeWidth={1.5 * invScale} />
                  <circle cx={end[0]} cy={end[1]} r={6 * invScale} fill="#F59E0B" stroke="#0B111A" strokeWidth={1.5 * invScale} />
                </g>
              );
            })()}

            {/* Demand Heatmap Overlay */}
            {showHeatmap && (
              <g pointerEvents="none">
                {visibleCities.map((city) => {
                  const pt = cityPoints[city.id];
                  if (!pt) return null;
                  const demand = getCityOutboundDemand(state, city.id);
                  if (demand.level === 'low') return null;
                  const isHigh = demand.level === 'high';
                  const color = demand.hasSurge ? '#10B981' : isHigh ? '#F59E0B' : '#34D399';
                  const radius = (isHigh ? (demand.hasSurge ? 36 : 28) : 18) * invScale;
                  return (
                    <g key={`hm-${city.id}`}>
                      <circle cx={pt.x} cy={pt.y} r={radius} fill={color} fillOpacity={isHigh ? 0.14 : 0.08} />
                      <circle cx={pt.x} cy={pt.y} r={radius * 0.55} fill={color} fillOpacity={isHigh ? 0.18 : 0.1} />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Cities / Trade Hubs */}
            <g>
              {visibleCities.map((city) => {
                const pt = cityPoints[city.id];
                if (!pt) return null;
                const hub = hubByCity[city.id];
                const isHQ = Boolean(hub?.isHQ);
                const isSelected = selectedCityId === city.id;
                const isHovered = hoveredCityId === city.id;
                const idleCount = idleCountByCity[city.id] ?? 0;
                const showLabel = shouldShowLabel(city);
                const isCompatible = isCityCompatibleWithLayer(city, layer);
                const dotOpacity = layer === 'all' || isCompatible || isSelected || isHovered || isHQ ? 1 : 0.22;

                return (
                  <g
                    key={city.id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    opacity={dotOpacity}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!dragRef.current.moved) {
                        onSelectCity(city.id);
                      }
                    }}
                    onMouseEnter={() => setHoveredCityId(city.id)}
                    onMouseLeave={() => setHoveredCityId(null)}
                    className="cursor-pointer"
                  >
                    <circle r={Math.max(8, 10 * invScale)} fill="transparent" />

                    {isSelected && (
                      <circle
                        r={11 * invScale}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth={1.6 * invScale}
                        strokeOpacity="0.92"
                      />
                    )}

                    {isHQ ? (
                      <g filter="url(#hqGlowProj)">
                        <circle r={8.5 * invScale} fill="#F59E0B" fillOpacity="0.22" />
                        <polygon
                          points={`0,${-7.5 * invScale} ${2.2 * invScale},${-2.2 * invScale} ${7.8 * invScale},${-2.2 * invScale} ${3.2 * invScale},${1.6 * invScale} ${4.8 * invScale},${7 * invScale} 0,${3.8 * invScale} ${-4.8 * invScale},${7 * invScale} ${-3.2 * invScale},${1.6 * invScale} ${-7.8 * invScale},${-2.2 * invScale} ${-2.2 * invScale},${-2.2 * invScale}`}
                          fill="#FBBF24"
                          stroke="#0B111A"
                          strokeWidth={1 * invScale}
                        />
                      </g>
                    ) : hub ? (
                      <rect
                        x={-5 * invScale}
                        y={-5 * invScale}
                        width={10 * invScale}
                        height={10 * invScale}
                        rx={1.6 * invScale}
                        transform="rotate(45)"
                        fill={hub.isInternational ? '#38BDF8' : hub.level === 3 ? '#F59E0B' : hub.level === 2 ? '#38BDF8' : '#10B981'}
                        stroke="#0B111A"
                        strokeWidth={1.2 * invScale}
                      />
                    ) : (
                      <circle
                        r={(city.isInternational ? 4.0 : city.tier === 1 ? 3.8 : city.tier === 2 ? 2.8 : 2.0) * invScale}
                        fill={getDotColor(city, isHovered, isSelected)}
                        stroke="#0B111A"
                        strokeWidth={0.9 * invScale}
                      />
                    )}

                    {idleCount > 0 && !isHQ && !hub && (
                      <circle cx={4.2 * invScale} cy={-4.2 * invScale} r={2.5 * invScale} fill="#38BDF8" />
                    )}

                    {showLabel && (
                      <g transform={`translate(0, ${(isHQ ? 15 : hub ? 12.5 : 10) * invScale})`} pointerEvents="none">
                        <text
                          textAnchor="middle"
                          fontSize={(mapMode === 'world' ? 9.5 : isHQ ? 11 : hub || city.tier === 1 ? 9.8 : 8.5) * invScale}
                          fontWeight={isHQ || hub || isSelected ? 600 : 500}
                          fontFamily="DM Sans, sans-serif"
                          fill={isHQ ? '#FDE68A' : isSelected ? '#FFFFFF' : city.isInternational ? '#BAE6FD' : hub ? '#E2E8F0' : '#94A3B8'}
                          stroke="#080E17"
                          strokeWidth={3.0 * invScale}
                          paintOrder="stroke"
                        >
                          {city.name}
                          {hub ? ` (L${hub.level})` : ''}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Route Preview Overlay Card */}
      {previewData && onClearPreview && onDispatchPreview && (
        <RoutePreviewOverlay
          preview={previewData}
          currency={state.currency}
          onClose={onClearPreview}
          onDispatch={onDispatchPreview}
        />
      )}

      {/* City Inspector Panel */}
      {selectedCity && (
        <CitySheet
          city={selectedCity}
          state={state}
          onClose={() => onSelectCity(null)}
          onBuyHub={onBuyHub}
          onUpgradeHub={onUpgradeHub}
          onOpenDispatchForContract={onOpenDispatchForContract}
          onRelocateVehicle={onRelocateVehicle}
        />
      )}
    </div>
  );
}
