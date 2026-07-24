import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { MousePointerSquareDashed, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useHotspots } from "@/hooks/use-analytics";

const CRIME_TYPES = ["All Crime Heads", "Theft", "Robbery", "Assault", "NDPS"];



export default function HotspotsMap() {
  const [lassoActive, setLassoActive] = useState(false);
  const [timeValue, setTimeValue] = useState(50);
  const [crimeTypeFilter, setCrimeTypeFilter] = useState("All Crime Heads");

  const { data: hotspots, isLoading, isError, refetch } = useHotspots({
    crimeType: crimeTypeFilter !== "All Crime Heads" ? crimeTypeFilter : undefined,
  });

  const getColor = (intensity: number) => {
    if (intensity > 0.7) return "#ef4444";
    if (intensity > 0.4) return "#f59e0b";
    return "#22c55e";
  };

  // Normalise lat/lng: backend returns { clusters: [...] } or array from Python ML sidecar
  const rawClusters = Array.isArray(hotspots) 
    ? hotspots 
    : (hotspots as any)?.clusters ?? (hotspots as any)?.sql_grid_hotspots ?? [];

  const parsedSpots = rawClusters.map((s: any, i: number) => ({
    id: s.cluster_id ?? s.id ?? i,
    position: [
      Number(s.center_lat ?? s.lat ?? s.latitude ?? 12.9716),
      Number(s.center_lon ?? s.lng ?? s.longitude ?? 77.5946),
    ] as [number, number],
    intensity: Number(s.intensity ?? Math.min(1, (s.case_count ?? 10) / 60)),
    type: s.crimeType ?? s.crime_head ?? "Cluster",
    count: Number(s.case_count ?? s.count ?? 1),
  }));

  const spots = parsedSpots;

  return (
    <div className="relative h-full w-full min-h-[500px] flex flex-col overflow-hidden bg-background">
      {/* Toolbar */}
      <div className="min-h-10 py-2 border-b border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between px-4 shrink-0 z-10 gap-2">
        <div className="flex items-center gap-3">
          <Button 
            variant={lassoActive ? "default" : "outline"} 
            size="sm" 
            onClick={() => setLassoActive(!lassoActive)} 
            className="h-7 text-xs gap-2"
          >
            <MousePointerSquareDashed className="h-3.5 w-3.5" />
            Lasso Select {lassoActive && "(Active)"}
          </Button>
          {isLoading && <Loader2 className="h-4 w-4 text-primary animate-spin" />}
          {isError && (
            <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive gap-1.5" onClick={() => refetch()}>
              <AlertCircle className="h-3.5 w-3.5" /> Backend offline — retry
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <select 
            className="bg-background border border-border rounded text-xs px-2 py-1 focus:outline-none"
            value={crimeTypeFilter}
            onChange={(e) => setCrimeTypeFilter(e.target.value)}
          >
            {CRIME_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
          <select className="bg-background border border-border rounded text-xs px-2 py-1 focus:outline-none">
            <option>Bengaluru City Range</option>
            <option>Bengaluru Rural</option>
          </select>
          {spots.length > 0 && (
            <span className="text-[11px] text-muted-foreground font-mono">{spots.length} clusters</span>
          )}
        </div>
      </div>

      {/* Map Container */}
      <div className="flex-1 w-full relative z-0 min-h-[450px]">
        <MapContainer 
          center={[12.9716, 77.5946]} 
          zoom={12} 
          style={{ height: "100%", width: "100%", minHeight: "450px" }}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {spots.map((spot) => (
            <CircleMarker
              key={spot.id}
              center={spot.position}
              pathOptions={{
                color: getColor(spot.intensity),
                fillColor: getColor(spot.intensity),
                fillOpacity: 0.6,
                weight: 0
              }}
              radius={8 + spot.intensity * 18}
            >
              <Popup className="text-xs">
                <div className="font-semibold">{spot.type} Hotspot</div>
                <div>Density: {Math.round(spot.intensity * 100)}%</div>
                <div>Recent Cases: {spot.count}</div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {/* Timeline slider */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-card/90 backdrop-blur border border-border p-3 rounded-lg shadow-lg w-[calc(100%-2rem)] max-w-sm sm:w-96 z-[400]">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>Jan 2025</span>
          <span className="font-medium text-foreground">Timeline</span>
          <span>Mar 2026</span>
        </div>
        <input 
          type="range" 
          min="0" max="100" 
          value={timeValue} 
          onChange={(e) => setTimeValue(parseInt(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
      </div>
    </div>
  );
}
