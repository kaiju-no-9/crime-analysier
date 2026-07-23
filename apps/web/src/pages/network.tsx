import { useEffect, useRef, useState, useMemo } from "react";
import cytoscape from "cytoscape";
import { 
  Plus, Minus, Maximize, Share2, Download, Layers, 
  Search, Filter, ShieldAlert, FileText, UserX, 
  HeartPulse, BadgeCheck, CreditCard, Car, Phone, 
  RefreshCw, Eye, EyeOff, LayoutGrid, Network, 
  Table, ChevronRight, X, Sparkles, CheckCircle2, 
  AlertTriangle, ArrowUpRight, Activity
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NetworkCardView, NetworkNode, NetworkEdge } from "@/components/network-card-view";
import { useLocation } from "wouter";

// Rich Mock Dataset
const mockNodes: NetworkNode[] = [
  // Case Files
  { id: "c1", label: "Case 1044/2026", type: "case", details: { station: "Koramangala PS", section: "BNS 303 (Theft)", status: "Under Investigation" } },
  { id: "c2", label: "Case 1051/2026", type: "case", details: { station: "Koramangala PS", section: "BNS 316 (Fraud)", status: "Under Investigation" } },
  { id: "c3", label: "Case 1045/2026", type: "case", details: { station: "Whitefield PS", section: "BNS 309 (Robbery)", status: "Chargesheeted" } },
  
  // Accused & Suspects
  { id: "p1", label: "Ramesh Gowda", type: "accused", risk: "high", riskScore: 88, details: { address: "BTM Layout, Bengaluru", section: "BNS 303, BNS 305" } },
  { id: "p2", label: "Syed Imran", type: "accused", risk: "medium", riskScore: 65, details: { address: "Shivajinagar, Bengaluru", section: "BNS 303" } },
  { id: "p3", label: "Kiran Shetty", type: "accused", risk: "low", riskScore: 35, details: { address: "Whitefield, Bengaluru", section: "BNS 316" } },
  { id: "p4", label: "Mohammed Ali", type: "accused", risk: "high", riskScore: 92, details: { address: "Frazer Town, Bengaluru", section: "BNS 309" } },
  { id: "p5", label: "Suresh Babu", type: "accused", risk: "medium", riskScore: 72, details: { address: "Peenya, Bengaluru", section: "BNS 316" } },

  // Victims & Complainants
  { id: "v1", label: "Priya Kumar", type: "victim", details: { address: "Koramangala 4th Block" } },
  { id: "v2", label: "Venkatesh Rao", type: "victim", details: { address: "Jayanagar 3rd Block" } },

  // Officers
  { id: "o1", label: "PI Ashok Kumar", type: "officer", details: { station: "Koramangala PS" } },
  { id: "o2", label: "PSI Meena R", type: "officer", details: { station: "Whitefield PS" } },

  // Financial & Tech Trail
  { id: "a1", label: "HDFC A/C x4452", type: "account", details: { bank: "HDFC Bank (Koramangala Br)" } },
  { id: "a2", label: "SBI A/C x9811", type: "account", details: { bank: "State Bank of India" } },
  { id: "t1", label: "+91 98860 12345", type: "phone", details: { phoneNo: "Airtel Karnataka Circle" } },
  { id: "m1", label: "KA-01-MJ-4092", type: "vehicle", details: { vehicleNo: "Pulsar 220 (Black)" } },
];

const mockEdges: NetworkEdge[] = [
  // Case 1044 links
  { id: "e1", source: "p1", target: "c1", label: "Accused In" },
  { id: "e2", source: "p2", target: "c1", label: "Co-Accused" },
  { id: "e3", source: "c1", target: "v1", label: "Victim/Complainant" },
  { id: "e4", source: "o1", target: "c1", label: "Investigating Officer" },
  { id: "e5", source: "p1", target: "p2", label: "Known Associate" },
  { id: "e6", source: "p1", target: "a1", label: "Beneficiary A/C" },
  { id: "e7", source: "p1", target: "m1", label: "Getaway Vehicle" },

  // Case 1051 links
  { id: "e8", source: "p3", target: "c2", label: "Accused In" },
  { id: "e9", source: "p2", target: "c2", label: "Suspect In" },
  { id: "e10", source: "p5", target: "c2", label: "Mastermind" },
  { id: "e11", source: "p5", target: "a2", label: "Money Trail" },
  { id: "e12", source: "p3", target: "t1", label: "Registered Sim" },
  { id: "e13", source: "o1", target: "c2", label: "Lead Officer" },

  // Case 1045 links
  { id: "e14", source: "p4", target: "c3", label: "Prime Accused" },
  { id: "e15", source: "c3", target: "v2", label: "Victim" },
  { id: "e16", source: "o2", target: "c3", label: "Investigating Officer" },
  { id: "e17", source: "p4", target: "p1", label: "Syndicate Link" },
  { id: "e18", source: "a1", target: "a2", label: "Wire Transfer" },
];

type LayoutType = "concentric" | "breadthfirst" | "circle" | "grid" | "cose";
type ViewMode = "graph" | "cards" | "matrix";

const SVG_ICONS = {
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
  const [, setLocation] = useLocation();

  const [viewMode, setViewMode] = useState<ViewMode>("graph");
  const [layoutType, setLayoutType] = useState<LayoutType>("concentric");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null);
  const [isolatedNodeId, setIsolatedNodeId] = useState<string | null>(null);
  const [graphStats, setGraphStats] = useState({ totalNodes: 0, totalEdges: 0, highRiskCount: 0 });

  const activeNodes = useMemo(() => {
    let list = mockNodes;
    if (isolatedNodeId) {
      const connectedIds = new Set<string>([isolatedNodeId]);
      mockEdges.forEach(e => {
        if (e.source === isolatedNodeId) connectedIds.add(e.target);
        if (e.target === isolatedNodeId) connectedIds.add(e.source);
      });
      list = list.filter(n => connectedIds.has(n.id));
    }
    if (selectedType !== "all") {
      list = list.filter(n => n.type === selectedType);
    }
    return list;
  }, [isolatedNodeId, selectedType]);

  const activeEdges = useMemo(() => {
    const nodeIds = new Set(activeNodes.map(n => n.id));
    return mockEdges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target));
  }, [activeNodes]);

  useEffect(() => {
    setGraphStats({
      totalNodes: activeNodes.length,
      totalEdges: activeEdges.length,
      highRiskCount: activeNodes.filter(n => n.risk === "high").length
    });
  }, [activeNodes, activeEdges]);

  useEffect(() => {
    if (viewMode !== "graph" || !containerRef.current) return;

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
            rows: Math.ceil(Math.sqrt(activeNodes.length)),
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
        { selector: 'node[type="account"]', style: { "background-color": colors.account, "shape": "ellipse", "width": 46, "height": 46 } },
        { selector: 'node[type="phone"]',   style: { "background-color": colors.phone, "shape": "ellipse", "width": 44, "height": 44 } },
        { selector: 'node[type="vehicle"]', style: { "background-color": colors.vehicle, "shape": "ellipse", "width": 46, "height": 46 } },

        { selector: 'node[risk="high"]', style: { "border-width": 3.5, "border-color": "#ef4444", "border-opacity": 1 } },
        { selector: 'node[risk="medium"]', style: { "border-width": 2.5, "border-color": "#f59e0b", "border-opacity": 0.9 } },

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
      const matchedNode = mockNodes.find(n => n.id === nodeData.id);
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

    cy.on("mouseover", "node", (evt) => {
      const node = evt.target;
      const neighborhood = node.closedNeighborhood();
      cy.elements().addClass("dimmed");
      neighborhood.removeClass("dimmed").addClass("highlighted");
    });

    cy.on("mouseout", "node", () => {
      cy.elements().removeClass("dimmed highlighted");
    });

    cy.ready(() => {
      cy.fit(undefined, 60);
      cy.center();
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [viewMode, layoutType, activeNodes, activeEdges]);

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
    if (cyRef.current) {
      cyRef.current.fit(undefined, 60);
    }
  };

  const getConnectedDetails = (nodeId: string) => {
    const connectedEdges = mockEdges.filter(e => e.source === nodeId || e.target === nodeId);
    return connectedEdges.map(edge => {
      const otherId = edge.source === nodeId ? edge.target : edge.source;
      const otherNode = mockNodes.find(n => n.id === otherId);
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
              Syndicate Knowledge &amp; Entity Network
            </h2>
            <p className="text-xs text-muted-foreground">
              Interactive relationship graph mapping accused individuals, case files, bank trails, and getaway assets.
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
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-500/10 border border-red-500/20 text-red-500">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>High Risk:</span>
            <span className="font-bold">{graphStats.highRiskCount}</span>
          </div>

          <Button variant="outline" size="sm" onClick={handleReset} className="h-7 gap-1 text-xs ml-2">
            <RefreshCw className="h-3 w-3" /> Reset View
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
            { id: "all", label: "All Entities", icon: Layers, count: mockNodes.length },
            { id: "case", label: "Cases", icon: FileText, count: mockNodes.filter(n => n.type === "case").length },
            { id: "accused", label: "Accused", icon: UserX, count: mockNodes.filter(n => n.type === "accused").length },
            { id: "victim", label: "Victims", icon: HeartPulse, count: mockNodes.filter(n => n.type === "victim").length },
            { id: "officer", label: "Officers", icon: BadgeCheck, count: mockNodes.filter(n => n.type === "officer").length },
            { id: "account", label: "Accounts", icon: CreditCard, count: mockNodes.filter(n => n.type === "account").length },
            { id: "phone", label: "Phones", icon: Phone, count: mockNodes.filter(n => n.type === "phone").length },
            { id: "vehicle", label: "Vehicles", icon: Car, count: mockNodes.filter(n => n.type === "vehicle").length },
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
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search name, case ID, section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-7 bg-background border border-border rounded-md pl-8 pr-7 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1.5 text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {viewMode === "graph" && (
            <div className="flex items-center gap-1 bg-background border border-border rounded-md p-0.5">
              <span className="text-[11px] text-muted-foreground px-2 font-medium">Layout:</span>
              {(["concentric", "breadthfirst", "circle", "grid", "cose"] as LayoutType[]).map(l => (
                <button
                  key={l}
                  onClick={() => setLayoutType(l)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize transition-all ${
                    layoutType === l ? "bg-primary text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                  }`}
                  title={`Switch to ${l} layout`}
                >
                  {l === "concentric" ? "Concentric" : l === "breadthfirst" ? "Tree" : l}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main View Area */}
      <div className="flex-1 relative overflow-hidden bg-background">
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

            {/* Floating Graph Legend (Bottom Left) */}
            <div className="absolute bottom-4 left-4 z-10 bg-card/90 backdrop-blur border border-border p-3 rounded-lg shadow-md text-xs space-y-2 max-w-xs hidden md:block">
              <h4 className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Graph Key</h4>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span>Case File</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div><span>Accused</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><span>Victim</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-500"></div><span>Bank Account</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-purple-500"></div><span>Officer</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-cyan-500"></div><span>Vehicle</span></div>
              </div>
            </div>

            {/* Isolated Node Notice */}
            {isolatedNodeId && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-primary/10 text-primary border border-primary/20 backdrop-blur px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-md">
                <Filter className="h-3.5 w-3.5" />
                Isolated Subgraph Mode: {mockNodes.find(n => n.id === isolatedNodeId)?.label}
                <button onClick={() => setIsolatedNodeId(null)} className="ml-1 hover:text-primary-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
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
                <h3 className="font-semibold text-sm">Entity Connections & Relationships ({activeEdges.length})</h3>
                <span className="text-xs text-muted-foreground">Tabular Link Breakdown</span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/60 border-b border-border font-semibold text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="p-3">Source Entity</th>
                    <th className="p-3">Relationship Link</th>
                    <th className="p-3">Target Entity</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeEdges.map(edge => {
                    const sourceNode = mockNodes.find(n => n.id === edge.source);
                    const targetNode = mockNodes.find(n => n.id === edge.target);
                    if (!sourceNode || !targetNode) return null;

                    return (
                      <tr key={edge.id} className="hover:bg-accent/30 transition-colors">
                        <td className="p-3 font-medium">
                          <button onClick={() => setSelectedNode(sourceNode)} className="hover:underline flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                            {sourceNode.label}
                            <span className="text-[10px] text-muted-foreground font-mono">({sourceNode.id})</span>
                          </button>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-muted border font-mono text-[11px]">
                            {edge.label}
                          </span>
                        </td>
                        <td className="p-3 font-medium">
                          <button onClick={() => setSelectedNode(targetNode)} className="hover:underline flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            {targetNode.label}
                            <span className="text-[10px] text-muted-foreground font-mono">({targetNode.id})</span>
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <Button variant="ghost" size="sm" onClick={() => setSelectedNode(sourceNode)} className="h-6 px-2 text-[11px]">
                            Inspect <ChevronRight className="h-3 w-3 ml-0.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Selected Entity Inspector Side Drawer Mobile Backdrop */}
        {selectedNode && (
          <div 
            className="absolute inset-0 bg-background/50 backdrop-blur-xs z-15 sm:hidden"
            onClick={() => setSelectedNode(null)}
          />
        )}

        {/* Selected Entity Inspector Side Drawer */}
        {selectedNode && (
          <div className="absolute top-4 right-4 bottom-4 w-[calc(100vw-32px)] sm:w-96 bg-card border border-border shadow-lg rounded p-4 z-20 flex flex-col animate-in slide-in-from-right-6 overflow-hidden">
            
            {/* Header */}
            <div className="flex items-start justify-between border-b border-border pb-3 mb-3 shrink-0">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  {selectedNode.type}
                </span>
                <h3 className="font-bold text-sm tracking-tight mt-1">{selectedNode.label}</h3>
                <p className="text-[10px] text-muted-foreground font-mono mt-0.5">ID: {selectedNode.id}</p>
              </div>
              <button 
                onClick={() => setSelectedNode(null)} 
                className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Attributes & Connections */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs select-text">
              
              {/* Threat Risk Level */}
              {selectedNode.risk && (
                <div className="p-3 rounded border bg-secondary/30 border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-muted-foreground">Threat Status:</span>
                    <span className={`font-bold capitalize px-2 py-0.5 rounded text-[10px] ${
                      selectedNode.risk === "high" ? "bg-red-500/10 text-red-500 border border-red-500/20" :
                      selectedNode.risk === "medium" ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                      "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                    }`}>
                      {selectedNode.risk} Risk
                    </span>
                  </div>

                  {selectedNode.riskScore !== undefined && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                        <span>Risk Index Score</span>
                        <span>{selectedNode.riskScore}/100</span>
                      </div>
                      <div className="w-full bg-muted h-1.5 rounded overflow-hidden">
                        <div 
                          className={`h-full ${
                            selectedNode.riskScore > 75 ? "bg-red-500" : selectedNode.riskScore > 40 ? "bg-amber-500" : "bg-emerald-500"
                          }`}
                          style={{ width: `${selectedNode.riskScore}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Entity Attributes Table */}
              <div className="space-y-1.5">
                <h4 className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Entity Attributes</h4>
                <div className="border border-border rounded divide-y divide-border bg-card">
                  {selectedNode.details?.station && (
                    <div className="flex items-center justify-between p-2">
                      <span className="text-muted-foreground font-medium">Station / Hub</span>
                      <span className="font-semibold text-foreground text-right">{selectedNode.details.station}</span>
                    </div>
                  )}
                  {selectedNode.details?.section && (
                    <div className="flex items-center justify-between p-2">
                      <span className="text-muted-foreground font-medium">Sections</span>
                      <span className="font-mono text-foreground text-right">{selectedNode.details.section}</span>
                    </div>
                  )}
                  {selectedNode.details?.address && (
                    <div className="flex items-center justify-between p-2">
                      <span className="text-muted-foreground font-medium">Address / Origin</span>
                      <span className="font-medium text-foreground text-right max-w-[200px] truncate">{selectedNode.details.address}</span>
                    </div>
                  )}
                  {selectedNode.details?.bank && (
                    <div className="flex items-center justify-between p-2">
                      <span className="text-muted-foreground font-medium">Financial Facility</span>
                      <span className="font-semibold text-foreground text-right">{selectedNode.details.bank}</span>
                    </div>
                  )}
                  {selectedNode.details?.vehicleNo && (
                    <div className="flex items-center justify-between p-2">
                      <span className="text-muted-foreground font-medium">Registration No</span>
                      <span className="font-mono text-foreground text-right">{selectedNode.details.vehicleNo}</span>
                    </div>
                  )}
                  {selectedNode.details?.phoneNo && (
                    <div className="flex items-center justify-between p-2">
                      <span className="text-muted-foreground font-medium">Telecom Connection</span>
                      <span className="font-mono text-foreground text-right">{selectedNode.details.phoneNo}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Directly Linked Relationship Connections */}
              <div className="space-y-1.5">
                <h4 className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground">
                  Direct Connections ({getConnectedDetails(selectedNode.id).length})
                </h4>
                <div className="space-y-1">
                  {getConnectedDetails(selectedNode.id).map(({ edge, otherNode }) => {
                    if (!otherNode) return null;
                    return (
                      <div 
                        key={edge.id}
                        onClick={() => setSelectedNode(otherNode)}
                        className="p-2 border border-border rounded bg-muted/30 hover:bg-accent cursor-pointer transition-colors flex items-center justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">{otherNode.label}</p>
                          <span className="text-[10px] text-muted-foreground font-mono">{edge.label}</span>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Subgraph Isolation Controls */}
            <div className="pt-3 border-t border-border flex flex-col gap-1.5 shrink-0">
              <Button 
                size="sm" 
                className="w-full gap-1.5 text-xs h-8 rounded"
                onClick={() => setIsolatedNodeId(isolatedNodeId === selectedNode.id ? null : selectedNode.id)}
              >
                <Filter className="h-3.5 w-3.5" />
                {isolatedNodeId === selectedNode.id ? "Show All Entities" : "Isolate Local Connections"}
              </Button>
              {selectedNode.type === "case" && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full gap-1.5 text-xs h-8 rounded bg-card"
                  onClick={() => setLocation(`/case/${selectedNode.id}`)}
                >
                  <FileText className="h-3.5 w-3.5" /> View Full Case dossier
                </Button>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
