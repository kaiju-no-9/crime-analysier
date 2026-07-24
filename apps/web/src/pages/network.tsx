import { useEffect, useRef, useState, useMemo } from "react";
import cytoscape from "cytoscape";
import { 
  Plus, Minus, Maximize,
  Filter, UserX, 
  HeartPulse, BadgeCheck, CreditCard, Car, Phone, 
  RefreshCw, LayoutGrid, Network, 
  Table, ChevronRight, X, Sparkles,
  AlertTriangle, Activity, FileText, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NetworkCardView, NetworkNode, NetworkEdge } from "@/components/network-card-view";
import { graphApi } from "@workspace/api-client";

type LayoutType = "concentric" | "breadthfirst" | "circle" | "grid" | "cose";
type ViewMode = "graph" | "cards" | "matrix";

const SVG_ICONS: Record<string, string> = {
  accused: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="23" y2="14"/><line x1="23" y1="8" x2="17" y2="14"/></svg>`,
  officer: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
  victim: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  case: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  account: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
  phone: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2"/><line x1="12" x2="12.01" y1="18" y2="18"/></svg>`,
  vehicle: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>`
};

export default function NetworkGraph() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("graph");
  const [layoutType, setLayoutType] = useState<LayoutType>("concentric");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null);
  const [isolatedNodeId, setIsolatedNodeId] = useState<string | null>(null);
  const [graphStats, setGraphStats] = useState({ totalNodes: 0, totalEdges: 0, highRiskCount: 0 });

  const [nodes, setNodes] = useState<NetworkNode[]>([]);
  const [edges, setEdges] = useState<NetworkEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGraphData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await graphApi.query({});
      const rawNodes = (res as any)?.results?.nodes ?? res?.nodes ?? [];
      const rawEdges = (res as any)?.results?.edges ?? res?.edges ?? [];

      const formattedNodes: NetworkNode[] = rawNodes.map((n: any) => {
        const rawType = (n.type ?? "case").toLowerCase();
        const type = (["case", "accused", "victim", "officer", "account", "phone", "vehicle"].includes(rawType) ? rawType : "case") as NetworkNode["type"];
        return {
          id: String(n.id),
          label: String(n.label || n.name || n.id),
          type,
          risk: type === "accused" ? "high" : "none",
          riskScore: type === "accused" ? 85 : 0,
          details: n.properties || {}
        };
      });

      const formattedEdges: NetworkEdge[] = rawEdges.map((e: any, idx: number) => ({
        id: e.id || `e_${idx}`,
        source: String(e.from || e.source),
        target: String(e.to || e.target),
        label: String(e.relationship || e.label || "LINKED")
      }));

      setNodes(formattedNodes);
      setEdges(formattedEdges);
    } catch (err: any) {
      console.error("Failed to load backend graph network:", err);
      setError(err?.message || "Failed to load live network graph from backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGraphData();
  }, []);

  const activeNodes = useMemo(() => {
    let list = nodes;
    if (isolatedNodeId) {
      const connectedIds = new Set<string>([isolatedNodeId]);
      edges.forEach(e => {
        if (e.source === isolatedNodeId) connectedIds.add(e.target);
        if (e.target === isolatedNodeId) connectedIds.add(e.source);
      });
      list = list.filter(n => connectedIds.has(n.id));
    }
    if (selectedType !== "all") {
      list = list.filter(n => n.type === selectedType);
    }
    return list;
  }, [isolatedNodeId, selectedType, nodes, edges]);

  const activeEdges = useMemo(() => {
    const nodeIds = new Set(activeNodes.map(n => n.id));
    return edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target));
  }, [activeNodes, edges]);

  useEffect(() => {
    setGraphStats({
      totalNodes: activeNodes.length,
      totalEdges: activeEdges.length,
      highRiskCount: activeNodes.filter(n => n.risk === "high").length
    });
  }, [activeNodes, activeEdges]);

  useEffect(() => {
    if (viewMode !== "graph" || !containerRef.current || loading) return;

    const colors = {
      case: "#00d4aa",
      accused: "#ef4444",
      victim: "#10b981",
      officer: "#8b5cf6",
      account: "#f59e0b",
      phone: "#6366f1",
      vehicle: "#06b6d4",
      edge: "#4b5563",
      text: "#f3f4f6"
    };

    const isLightMode = !document.documentElement.classList.contains("dark");
    if (isLightMode) {
      colors.edge = "#9ca3af";
      colors.text = "#1f2937";
    }

    const elements = [
      ...activeNodes.map(n => ({
        data: {
          id: n.id,
          label: n.label,
          type: n.type,
          risk: n.risk || "none",
          riskScore: n.riskScore || 0,
          bgImage: SVG_ICONS[n.type] || SVG_ICONS.case
        }
      })),
      ...activeEdges.map(e => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label
        }
      }))
    ];

    const getLayoutConfig = (type: LayoutType) => {
      switch (type) {
        case "concentric":
          return {
            name: "concentric",
            padding: 80,
            concentric: (node: any) => {
              if (node.data("type") === "case") return 3;
              if (node.data("type") === "accused") return 2;
              return 1;
            },
            levelWidth: () => 1,
            minNodeSpacing: 110,
            spacingFactor: 1.55,
            nodeDimensionsIncludeLabels: true,
            animate: true,
            animationDuration: 400
          };
        case "breadthfirst":
          return {
            name: "breadthfirst",
            directed: true,
            padding: 80,
            spacingFactor: 1.5,
            nodeDimensionsIncludeLabels: true,
            animate: true,
            animationDuration: 400
          };
        case "circle":
          return {
            name: "circle",
            padding: 80,
            spacingFactor: 1.3,
            nodeDimensionsIncludeLabels: true,
            animate: true,
            animationDuration: 400
          };
        case "grid":
          return {
            name: "grid",
            padding: 80,
            nodeDimensionsIncludeLabels: true,
            rows: Math.ceil(Math.sqrt(Math.max(1, activeNodes.length))),
            animate: true,
            animationDuration: 400
          };
        case "cose":
        default:
          return {
            name: "cose",
            padding: 80,
            componentSpacing: 130,
            nodeRepulsion: () => 9000,
            idealEdgeLength: () => 130,
            edgeElasticity: () => 100,
            nestingFactor: 1.2,
            gravity: 1,
            numIter: 1000,
            nodeDimensionsIncludeLabels: true,
            animate: true,
            animationDuration: 400
          };
      }
    };

    const cy = cytoscape({
      container: containerRef.current,
      elements: elements,
      style: [
        {
          selector: "node",
          style: {
            "label": "data(label)",
            "color": colors.text,
            "text-valign": "bottom",
            "text-margin-y": 6,
            "font-size": "11px",
            "font-weight": 600,
            "font-family": "JetBrains Mono, sans-serif",
            "width": 44,
            "height": 44,
            "background-color": colors.officer,
            "background-image": "data(bgImage)",
            "background-fit": "none",
            "background-width": "55%",
            "background-height": "55%",
            "border-width": 2,
            "border-color": "rgba(255,255,255,0.3)",
            "border-opacity": 0.4,
            "text-background-opacity": 0.9,
            "text-background-color": isLightMode ? "#ffffff" : "#0a0e1a",
            "text-background-padding": "3px 6px",
            "text-background-shape": "roundrectangle",
            "transition-property": "background-color, border-color, width, height, opacity",
            "transition-duration": 0.2
          }
        },
        { selector: 'node[type="case"]',    style: { "background-color": colors.case, "shape": "ellipse", "width": 50, "height": 50 } },
        { selector: 'node[type="accused"]', style: { "background-color": colors.accused, "shape": "ellipse" } },
        { selector: 'node[type="victim"]',  style: { "background-color": colors.victim, "shape": "ellipse" } },
        { selector: 'node[type="officer"]', style: { "background-color": colors.officer, "shape": "ellipse" } },

        {
          selector: "edge",
          style: {
            "width": 2,
            "line-color": colors.edge,
            "target-arrow-color": colors.edge,
            "target-arrow-shape": "triangle",
            "curve-style": "bezier",
            "label": "data(label)",
            "font-size": "9px",
            "font-weight": 500,
            "font-family": "JetBrains Mono, sans-serif",
            "color": isLightMode ? "#374151" : "#9ca3af",
            "text-rotation": "autorotate",
            "text-background-opacity": 0.9,
            "text-background-color": isLightMode ? "#f3f4f6" : "#0f1423",
            "text-background-padding": "2px 5px",
            "opacity": 0.8
          }
        },

        {
          selector: ":selected",
          style: {
            "overlay-color": "#00d4aa",
            "overlay-padding": 6,
            "overlay-opacity": 0.35,
            "border-width": 4,
            "border-color": "#00d4aa"
          }
        },
        {
          selector: ".highlighted",
          style: {
            "opacity": 1,
            "border-width": 4,
            "border-color": "#00d4aa",
            "font-weight": 700
          }
        },
        {
          selector: ".dimmed",
          style: {
            "opacity": 0.15
          }
        }
      ],
      layout: getLayoutConfig(layoutType)
    });

    cy.on("tap", "node", (evt) => {
      const nodeData = evt.target.data();
      const matchedNode = nodes.find(n => n.id === nodeData.id);
      if (matchedNode) {
        setSelectedNode(matchedNode);
      }
    });

    cy.on("tap", (evt) => {
      if (evt.target === cy) {
        setSelectedNode(null);
        cy.elements().removeClass("dimmed highlighted");
      }
    });

    cy.ready(() => {
      cy.fit(undefined, 60);
      cy.center();
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [viewMode, layoutType, activeNodes, activeEdges, loading, nodes]);

  useEffect(() => {
    if (!cyRef.current || viewMode !== "graph") return;
    const cy = cyRef.current;
    
    if (searchQuery.trim() === "") {
      cy.elements().removeClass("dimmed highlighted");
      return;
    }

    const query = searchQuery.toLowerCase();
    const matched = cy.nodes().filter(node => node.data("label").toLowerCase().includes(query) || node.data("id").toLowerCase().includes(query));

    if (matched.length > 0) {
      cy.elements().addClass("dimmed");
      matched.removeClass("dimmed").addClass("highlighted");
      matched.neighborhood().removeClass("dimmed");
    } else {
      cy.elements().removeClass("dimmed highlighted");
    }
  }, [searchQuery, viewMode]);

  const handleZoom = (inOut: "in" | "out") => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    cy.zoom({
      level: cy.zoom() * (inOut === "in" ? 1.25 : 0.75),
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 }
    });
  };

  const handleFit = () => {
    if (!cyRef.current) return;
    cyRef.current.fit(undefined, 60);
    cyRef.current.center();
  };

  const handleReset = () => {
    setIsolatedNodeId(null);
    setSelectedType("all");
    setSearchQuery("");
    setSelectedNode(null);
    loadGraphData();
  };

  const getConnectedDetails = (nodeId: string) => {
    const connectedEdges = edges.filter(e => e.source === nodeId || e.target === nodeId);
    return connectedEdges.map(edge => {
      const otherId = edge.source === nodeId ? edge.target : edge.source;
      const otherNode = nodes.find(n => n.id === otherId);
      return { edge, otherNode };
    });
  };

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden">
      {/* Top Header & Metrics Bar */}
      <div className="border-b border-border bg-card/90 backdrop-blur-md px-6 py-3 shrink-0 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
          <div>
            <h2 className="font-bold text-base tracking-tight flex items-center gap-2 text-foreground">
              <Network className="h-5 w-5 text-primary" />
              Live CCTNS Knowledge &amp; Entity Network
            </h2>
            <p className="text-xs text-muted-foreground">
              Real-time relationship graph powered directly by PostgreSQL &amp; Neo4j.
            </p>
          </div>

          <div className="flex items-center bg-muted/60 p-0.5 rounded-xl border border-border/80 text-xs font-medium self-start sm:self-auto overflow-x-auto max-w-full">
            <button
              onClick={() => setViewMode("graph")}
              className={`flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg transition-all whitespace-nowrap ${
                viewMode === "graph" ? "bg-card text-primary shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Network className="h-3.5 w-3.5" /> Graph Network
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg transition-all whitespace-nowrap ${
                viewMode === "cards" ? "bg-card text-primary shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Visual Cards
            </button>
            <button
              onClick={() => setViewMode("matrix")}
              className={`flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg transition-all whitespace-nowrap ${
                viewMode === "matrix" ? "bg-card text-primary shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Table className="h-3.5 w-3.5" /> Matrix Table
            </button>
          </div>
        </div>

        {/* Live Metrics Ribbon */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-accent border border-border">
            <Activity className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Entities:</span>
            <span className="font-bold">{graphStats.totalNodes}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-accent border border-border">
            <Sparkles className="h-3.5 w-3.5 text-blue-500" />
            <span className="text-muted-foreground">Links:</span>
            <span className="font-bold">{graphStats.totalEdges}</span>
          </div>

          <Button variant="outline" size="sm" onClick={handleReset} className="h-7 gap-1 text-xs ml-2">
            <RefreshCw className="h-3 w-3" /> Refresh Live Data
          </Button>
        </div>
      </div>

      {/* Filter & Layout Control Strip */}
      <div className="border-b border-border bg-card/60 px-6 py-2 shrink-0 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          <span className="text-muted-foreground font-medium mr-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Filter:
          </span>
          {[
            { id: "all", label: "All Entities", icon: Network, count: nodes.length },
            { id: "case", label: "Cases", icon: FileText, count: nodes.filter(n => n.type === "case").length },
            { id: "accused", label: "Accused", icon: UserX, count: nodes.filter(n => n.type === "accused").length },
            { id: "victim", label: "Victims", icon: HeartPulse, count: nodes.filter(n => n.type === "victim").length },
          ].map(typeItem => (
            <button
              key={typeItem.id}
              onClick={() => setSelectedType(typeItem.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all text-xs font-medium whitespace-nowrap ${
                selectedType === typeItem.id 
                  ? "bg-primary text-primary-foreground border-primary font-semibold shadow-sm" 
                  : "bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              <typeItem.icon className="h-3 w-3" />
              {typeItem.label}
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${selectedType === typeItem.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {typeItem.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-48 sm:w-60">
            <input
              type="text"
              placeholder="Search name, case ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-7 bg-background border border-border rounded-md pl-3 pr-7 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1.5 text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main View Area */}
      <div className="flex-1 relative overflow-hidden bg-background">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-muted-foreground">Fetching live graph data from backend...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3">
            <AlertTriangle className="h-8 w-8 text-destructive" />
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button size="sm" onClick={loadGraphData} className="gap-2">
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          </div>
        ) : (
          <>
            {viewMode === "graph" && (
              <div className="w-full h-full relative">
                <div 
                  ref={containerRef} 
                  className="w-full h-full cursor-grab active:cursor-grabbing"
                  style={{
                    backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
                    backgroundSize: "32px 32px"
                  }}
                />

                {/* Floating Zoom Docks */}
                <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                  <div className="bg-card/90 backdrop-blur border border-border rounded-lg shadow-md flex flex-col p-1">
                    <Button variant="ghost" size="icon" onClick={() => handleZoom("in")} className="h-8 w-8" title="Zoom In"><Plus className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleZoom("out")} className="h-8 w-8" title="Zoom Out"><Minus className="h-4 w-4" /></Button>
                    <div className="h-px w-full bg-border my-0.5"></div>
                    <Button variant="ghost" size="icon" onClick={handleFit} className="h-8 w-8" title="Fit Graph to Screen"><Maximize className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
            )}

            {viewMode === "cards" && (
              <div className="w-full h-full overflow-y-auto p-6">
                <NetworkCardView 
                  nodes={activeNodes} 
                  edges={activeEdges} 
                  onSelectNode={(node) => setSelectedNode(node)}
                  selectedNodeId={selectedNode?.id}
                  searchQuery={searchQuery}
                  selectedType={selectedType}
                />
              </div>
            )}

            {viewMode === "matrix" && (
              <div className="w-full h-full overflow-y-auto p-6 max-w-7xl mx-auto">
                <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                  <div className="p-4 border-b border-border bg-muted/40 flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Entity Connections ({activeEdges.length})</h3>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/60 border-b border-border font-semibold text-muted-foreground uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Source Entity</th>
                        <th className="p-3">Relationship</th>
                        <th className="p-3">Target Entity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {activeEdges.map(edge => {
                        const sourceNode = nodes.find(n => n.id === edge.source);
                        const targetNode = nodes.find(n => n.id === edge.target);
                        if (!sourceNode || !targetNode) return null;

                        return (
                          <tr key={edge.id} className="hover:bg-accent/30 transition-colors">
                            <td className="p-3 font-medium">{sourceNode.label}</td>
                            <td className="p-3 font-mono">{edge.label}</td>
                            <td className="p-3 font-medium">{targetNode.label}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
