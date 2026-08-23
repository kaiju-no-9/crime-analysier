import * as React from 'react';
import { Helmet } from 'react-helmet-async';
import {
  PiGraph,
  PiMagnifyingGlass,
  PiList,
  PiArrowClockwise,
  PiPlusBold,
  PiMinusBold,
  PiCornersOut,
  PiArrowSquareOut,
  PiWarningCircle,
  PiUserFocus,
  PiGlobeHemisphereWest,
  PiFolder,
  PiX,
  PiSliders,
  PiTextT,
  PiShield,
  PiUser,
  PiFileText,
  PiBuildings,
} from 'react-icons/pi';
import { casesApi, graphApi } from '@/lib/api';
import { useLocation } from 'wouter';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NodeItem {
  id: string;
  label: string;
  type: 'Accused' | 'Victim' | 'Complainant' | 'Case' | 'Employee' | 'Unit' | string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  clusterId?: string;
  properties?: Record<string, any>;
}

interface EdgeItem {
  from: string;
  to: string;
  relationship: string;
  properties?: Record<string, any>;
}

type GraphMode = 'global' | 'case' | 'accused';
type LayoutAlgorithm = 'organized-hubs' | 'physics' | 'radial';

interface ClusterBounds {
  caseId: string;
  caseLabel: string;
  cx: number;
  cy: number;
  radius: number;
  nodes: NodeItem[];
}

// ─── Colors & Badging ─────────────────────────────────────────────────────────

const NODE_COLOR: Record<string, string> = {
  Accused: '#ef4444',     // Bright Red
  Victim: '#06b6d4',      // Cyan
  Complainant: '#f59e0b', // Amber
  Case: '#3b82f6',        // Blue
  Employee: '#8b5cf6',    // Purple Officer
  Unit: '#10b981',        // Emerald Station
};

const EDGE_COLOR: Record<string, string> = {
  ACCUSED_IN: '#ef4444',
  VICTIM_IN: '#06b6d4',
  COMPLAINED_IN: '#f59e0b',
  REGISTERED_BY: '#8b5cf6',
  REGISTERED_AT: '#10b981',
  CO_ACCUSED: '#f97316',  // Orange Bridge
  ARRESTED_FOR: '#ec4899',
  ARRESTED_BY: '#a855f7',
};

function getNodeColor(type: string): string {
  return NODE_COLOR[type] ?? '#9ca3af';
}
function getEdgeColor(rel: string): string {
  return EDGE_COLOR[rel] ?? '#6b7280';
}

// ─── Layout Engine: Highly Organized Hubs & Satellite Orbits ──────────────────

/**
 * Organized Case-Hub Layout:
 * Places each Case node in an evenly spaced grid/circle hub.
 * Accused, Victim, Officer, Unit nodes are placed in dedicated angular sectors around their parent Case:
 * - Accused: Top-Left sector (-135° to -45°)
 * - Victims: Top-Right sector (-45° to 45°)
 * - Officers: Bottom-Left sector (135° to 225°)
 * - Units: Bottom-Right sector (45° to 135°)
 */
function runOrganizedHubsLayout(
  rawNodes: Omit<NodeItem, 'x' | 'y'>[],
  edges: EdgeItem[],
  width = 1600,
  height = 1050
): { nodes: NodeItem[]; clusters: ClusterBounds[] } {
  const caseNodes = rawNodes.filter((n) => n.type === 'Case');
  const nonCaseNodes = rawNodes.filter((n) => n.type !== 'Case');

  const numCases = Math.max(caseNodes.length, 1);
  const cols = numCases <= 3 ? numCases : Math.ceil(Math.sqrt(numCases * 1.4));
  const rows = Math.ceil(numCases / cols);

  const paddingX = width / (cols + 1);
  const paddingY = height / (rows + 1);

  const casePositions = new Map<string, { x: number; y: number }>();
  const clusters: ClusterBounds[] = [];

  caseNodes.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = paddingX * (col + 1);
    const y = paddingY * (row + 1);
    casePositions.set(c.id, { x, y });
  });

  // Map nodes to connected case
  const nodeToCaseMap = new Map<string, string>();
  for (const edge of edges) {
    if (edge.relationship === 'ACCUSED_IN' || edge.relationship === 'VICTIM_IN' || edge.relationship === 'COMPLAINED_IN') {
      nodeToCaseMap.set(edge.from, edge.to);
    } else if (edge.relationship === 'REGISTERED_BY' || edge.relationship === 'REGISTERED_AT') {
      nodeToCaseMap.set(edge.to, edge.from);
    }
  }

  const resultNodes: NodeItem[] = [];
  const assigned = new Set<string>();

  // Add Case nodes
  for (const c of caseNodes) {
    const pos = casePositions.get(c.id) ?? { x: width / 2, y: height / 2 };
    resultNodes.push({ ...c, x: pos.x, y: pos.y, clusterId: c.id });
  }

  // Add satellite nodes around each case hub in structured quadrants
  for (const c of caseNodes) {
    const pos = casePositions.get(c.id) ?? { x: width / 2, y: height / 2 };
    const connectedSatellites = nonCaseNodes.filter((n) => nodeToCaseMap.get(n.id) === c.id && !assigned.has(n.id));

    const accused = connectedSatellites.filter((s) => s.type === 'Accused');
    const victims = connectedSatellites.filter((s) => s.type === 'Victim');
    const complainants = connectedSatellites.filter((s) => s.type === 'Complainant');
    const officers = connectedSatellites.filter((s) => s.type === 'Employee');
    const units = connectedSatellites.filter((s) => s.type === 'Unit');

    const clusterMembers: NodeItem[] = [resultNodes.find((n) => n.id === c.id)!];

    const placeSector = (items: typeof connectedSatellites, startAngle: number, endAngle: number, baseRadius: number) => {
      const step = items.length > 1 ? (endAngle - startAngle) / (items.length - 1) : 0;
      const midAngle = (startAngle + endAngle) / 2;

      items.forEach((item, idx) => {
        assigned.add(item.id);
        const angle = items.length === 1 ? midAngle : startAngle + idx * step;
        const r = baseRadius + (idx % 2) * 22;
        const nodeObj: NodeItem = {
          ...item,
          x: Math.round(pos.x + r * Math.cos(angle)),
          y: Math.round(pos.y + r * Math.sin(angle)),
          clusterId: c.id,
        };
        resultNodes.push(nodeObj);
        clusterMembers.push(nodeObj);
      });
    };

    // Dedicated Quadrant Placement:
    // 🔴 Accused: Top Sector (-135° to -45°)
    placeSector(accused, -Math.PI * 0.75, -Math.PI * 0.25, 125);

    // 🔵 Victims: Right Sector (-20° to 45°)
    placeSector(victims, -Math.PI * 0.1, Math.PI * 0.25, 130);

    // 🟡 Complainants: Bottom-Right Sector (45° to 90°)
    placeSector(complainants, Math.PI * 0.25, Math.PI * 0.5, 135);

    // 🟣 Officers: Left Sector (-165° to -110°)
    placeSector(officers, -Math.PI * 0.9, -Math.PI * 0.6, 130);

    // 🟢 Units: Bottom-Left Sector (110° to 160°)
    placeSector(units, Math.PI * 0.6, Math.PI * 0.9, 140);

    clusters.push({
      caseId: c.id,
      caseLabel: c.label,
      cx: pos.x,
      cy: pos.y,
      radius: 175,
      nodes: clusterMembers,
    });
  }

  // Position any leftover unassigned nodes cleanly in outer ring
  const unassigned = nonCaseNodes.filter((n) => !assigned.has(n.id));
  unassigned.forEach((node, i) => {
    const angle = (i / Math.max(unassigned.length, 1)) * 2 * Math.PI;
    resultNodes.push({
      ...node,
      x: Math.round(width / 2 + 420 * Math.cos(angle)),
      y: Math.round(height / 2 + 320 * Math.sin(angle)),
    });
  });

  return { nodes: resultNodes, clusters };
}

/**
 * Physics Force-Directed Simulation
 */
function runForceDirectedLayout(
  rawNodes: Omit<NodeItem, 'x' | 'y'>[],
  edges: EdgeItem[],
  width = 1400,
  height = 900,
  iterations = 200
): { nodes: NodeItem[]; clusters: ClusterBounds[] } {
  const cx = width / 2;
  const cy = height / 2;

  let nodes: NodeItem[] = rawNodes.map((n, idx) => {
    const angle = (idx / Math.max(rawNodes.length, 1)) * 2 * Math.PI;
    const r = n.type === 'Case' ? 160 : 320 + (idx % 3) * 60;
    return {
      ...n,
      x: cx + r * Math.cos(angle) + (Math.random() - 0.5) * 80,
      y: cy + r * Math.sin(angle) + (Math.random() - 0.5) * 80,
      vx: 0,
      vy: 0,
    };
  });

  const nodeMap = new Map<string, NodeItem>(nodes.map((n) => [n.id, n]));
  const repulsion = 8500;
  const springLength = 160;
  const springK = 0.04;
  const gravity = 0.01;
  const damping = 0.8;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const n1 = nodes[i];
        const n2 = nodes[j];
        let dx = n2.x - n1.x;
        let dy = n2.y - n1.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;

        if (dist < 500) {
          const force = repulsion / (dist * dist);
          n1.vx -= (dx / dist) * force;
          n1.vy -= (dy / dist) * force;
          n2.vx += (dx / dist) * force;
          n2.vy += (dy / dist) * force;
        }
      }
    }

    for (const edge of edges) {
      const source = nodeMap.get(edge.from);
      const target = nodeMap.get(edge.to);
      if (!source || !target) continue;

      let dx = target.x - source.x;
      let dy = target.y - source.y;
      let dist = Math.sqrt(dx * dx + dy * dy) || 1;

      const force = (dist - springLength) * springK;
      source.vx += (dx / dist) * force;
      source.vy += (dy / dist) * force;
      target.vx -= (dx / dist) * force;
      target.vy -= (dy / dist) * force;
    }

    for (const node of nodes) {
      node.vx += (cx - node.x) * gravity;
      node.vy += (cy - node.y) * gravity;
      node.vx *= damping;
      node.vy *= damping;
      node.x += node.vx;
      node.y += node.vy;
      node.x = Math.max(100, Math.min(width - 100, node.x));
      node.y = Math.max(100, Math.min(height - 100, node.y));
    }
  }

  return { nodes, clusters: [] };
}

/**
 * Radial Layout
 */
function runRadialLayout(
  rawNodes: Omit<NodeItem, 'x' | 'y'>[],
  width = 1400,
  height = 900
): { nodes: NodeItem[]; clusters: ClusterBounds[] } {
  const cx = width / 2;
  const cy = height / 2;

  const TYPE_RING_RADIUS: Record<string, number> = {
    Case: 150,
    Accused: 280,
    Victim: 400,
    Complainant: 400,
    Employee: 520,
    Unit: 600,
  };

  const groups = new Map<string, typeof rawNodes>();
  for (const n of rawNodes) {
    const g = groups.get(n.type) ?? [];
    g.push(n);
    groups.set(n.type, g);
  }

  const positioned: NodeItem[] = [];

  for (const [type, members] of groups) {
    const radius = TYPE_RING_RADIUS[type] ?? 450;
    const total = members.length;

    members.forEach((node, i) => {
      const angle = (i / Math.max(total, 1)) * 2 * Math.PI - Math.PI / 2;
      positioned.push({
        ...node,
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      });
    });
  }

  return { nodes: positioned, clusters: [] };
}

function computeLayout(
  rawNodes: Omit<NodeItem, 'x' | 'y'>[],
  edges: EdgeItem[],
  algo: LayoutAlgorithm = 'organized-hubs',
  width = 1400,
  height = 900
): { nodes: NodeItem[]; clusters: ClusterBounds[] } {
  if (algo === 'organized-hubs') {
    return runOrganizedHubsLayout(rawNodes, edges, width, height);
  } else if (algo === 'physics') {
    return runForceDirectedLayout(rawNodes, edges, width, height);
  } else {
    return runRadialLayout(rawNodes, width, height);
  }
}

// ─── Curved Bezier Edge Generator ─────────────────────────────────────────────

function getCurvedPath(x1: number, y1: number, x2: number, y2: number, curveFactor = 0.15): { path: string; midX: number; midY: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Perpendicular control point offset
  const normX = -dy / (dist || 1);
  const normY = dx / (dist || 1);

  const midX = (x1 + x2) / 2 + normX * dist * curveFactor;
  const midY = (y1 + y2) / 2 + normY * dist * curveFactor;

  const path = `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;
  return { path, midX, midY };
}

// ─── Stats Bar Component ──────────────────────────────────────────────────────

function StatsBar({ nodes, edges }: { nodes: NodeItem[]; edges: EdgeItem[] }) {
  const counts = nodes.reduce<Record<string, number>>((acc, n) => {
    acc[n.type] = (acc[n.type] ?? 0) + 1;
    return acc;
  }, {});

  const stats = [
    { label: 'Total Nodes', value: nodes.length, color: '#e5e7eb' },
    { label: 'Cases', value: counts['Case'] ?? 0, color: NODE_COLOR['Case'] },
    { label: 'Accused', value: counts['Accused'] ?? 0, color: NODE_COLOR['Accused'] },
    { label: 'Victims', value: counts['Victim'] ?? 0, color: NODE_COLOR['Victim'] },
    { label: 'Officers', value: counts['Employee'] ?? 0, color: NODE_COLOR['Employee'] },
    { label: 'Units', value: counts['Unit'] ?? 0, color: NODE_COLOR['Unit'] },
    { label: 'Edges', value: edges.length, color: '#9ca3af' },
  ];

  return (
    <div className="flex items-center gap-1 px-6 py-2 border-b border-border bg-card/60 overflow-x-auto shrink-0 select-none">
      {stats.map((s, i) => (
        <React.Fragment key={s.label}>
          {i > 0 && <div className="h-4 w-px bg-border mx-1 shrink-0" />}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
            <span className="text-xs text-muted-foreground font-medium">{s.label}:</span>
            <span className="text-xs font-bold text-foreground font-mono">{s.value}</span>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function NetworkGraph() {
  const [, setLocation] = useLocation();

  // View & mode state
  const [viewMode, setViewMode] = React.useState<'graph' | 'table'>('graph');
  const [graphMode, setGraphMode] = React.useState<GraphMode>('global');
  const [layoutAlgo, setLayoutAlgo] = React.useState<LayoutAlgorithm>('organized-hubs');

  // Case mode
  const [selectedCaseId, setSelectedCaseId] = React.useState<string>('');
  const [caseOptions, setCaseOptions] = React.useState<Array<{ id: string | number; crimeNo: string; caseNo: string }>>([]);

  // Accused mode
  const [accusedSearch, setAccusedSearch] = React.useState('');
  const [accusedSearchInput, setAccusedSearchInput] = React.useState('');

  // Graph data (raw from API)
  const [rawNodesData, setRawNodesData] = React.useState<any[]>([]);
  const [rawEdgesData, setRawEdgesData] = React.useState<EdgeItem[]>([]);

  // Layout results
  const [loading, setLoading] = React.useState(false);
  const [nodes, setNodes] = React.useState<NodeItem[]>([]);
  const [edges, setEdges] = React.useState<EdgeItem[]>([]);
  const [clusters, setClusters] = React.useState<ClusterBounds[]>([]);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Interaction & declutter filters
  const [selectedNode, setSelectedNode] = React.useState<NodeItem | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = React.useState<string | null>(null);
  const [filterSearch, setFilterSearch] = React.useState('');
  const [showAllEdgeLabels, setShowAllEdgeLabels] = React.useState(false);
  const [showClusterEnclosures, setShowClusterEnclosures] = React.useState(true);

  // Entity Type Toggles for decluttering
  const [enabledTypes, setEnabledTypes] = React.useState<Record<string, boolean>>({
    Case: true,
    Accused: true,
    Victim: true,
    Employee: true,
    Unit: true,
    Complainant: true,
  });

  // Zoom & Pan
  const [zoomLevel, setZoomLevel] = React.useState(0.8);
  const [panOffset, setPanOffset] = React.useState({ x: 0, y: 0 });
  const [draggingNodeId, setDraggingNodeId] = React.useState<string | null>(null);
  const [isPanning, setIsPanning] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });

  // ── Load cases list for case-mode dropdown ───────────────────────────────
  React.useEffect(() => {
    casesApi.list({ limit: 50 }).then((res) => {
      const list = (res as any).data || (res as any).items || [];
      setCaseOptions(list.map((c: any) => ({
        id: String(c.caseMasterId),
        crimeNo: c.crimeNo,
        caseNo: c.caseNo,
      })));
      if (list.length > 0) setSelectedCaseId(String(list[0].caseMasterId));
    }).catch(console.error);
  }, []);

  // Global Mode Repeat Offender Limit
  const [globalLimit, setGlobalLimit] = React.useState<number>(5);

  // ── Fetch network based on current mode ──────────────────────────────────
  const fetchNetwork = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let rawNodes: any[] = [];
      let rawEdges: EdgeItem[] = [];

      if (graphMode === 'global') {
        const res = await graphApi.query({ cypher: 'MATCH (n) RETURN n', limit: globalLimit });
        const resData = (res as any)?.results ?? res;
        rawNodes = resData.nodes || [];
        rawEdges = resData.edges || [];
      } else if (graphMode === 'case' && selectedCaseId) {
        const data = await casesApi.getNetwork(selectedCaseId);
        rawNodes = data.nodes || [];
        rawEdges = data.edges || [];
      } else if (graphMode === 'accused' && accusedSearch.trim()) {
        const data = await (graphApi as any).accusedNetwork(accusedSearch.trim());
        rawNodes = (data as any).nodes || [];
        rawEdges = (data as any).edges || [];
      } else {
        setLoading(false);
        return;
      }

      setRawNodesData(rawNodes);
      setRawEdgesData(rawEdges);
      setSelectedNode(null);
    } catch (err: any) {
      console.error('[Network] Fetch error:', err);
      setErrorMsg(err?.message ?? 'Failed to load graph data');
    } finally {
      setLoading(false);
    }
  }, [graphMode, selectedCaseId, accusedSearch, globalLimit]);

  React.useEffect(() => {
    if (graphMode === 'global') fetchNetwork();
  }, [graphMode, globalLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (graphMode === 'case' && selectedCaseId) fetchNetwork();
  }, [graphMode, selectedCaseId]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (graphMode === 'accused' && accusedSearch) fetchNetwork();
  }, [graphMode, accusedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Re-compute layout whenever raw data, enabled types, or algorithm changes
  React.useEffect(() => {
    const typeFilteredNodes = rawNodesData.filter((n) => enabledTypes[n.type] !== false);
    const searchFilteredNodes = filterSearch
      ? typeFilteredNodes.filter(
          (n) => n.label.toLowerCase().includes(filterSearch.toLowerCase()) || n.type.toLowerCase().includes(filterSearch.toLowerCase())
        )
      : typeFilteredNodes;

    const validNodeIds = new Set(searchFilteredNodes.map((n) => n.id));
    const validEdges = rawEdgesData.filter((e) => validNodeIds.has(e.from) && validNodeIds.has(e.to));

    const { nodes: positioned, clusters: computedClusters } = computeLayout(searchFilteredNodes, validEdges, layoutAlgo, 1400, 900);
    setNodes(positioned);
    setEdges(validEdges);
    setClusters(computedClusters);
  }, [rawNodesData, rawEdgesData, enabledTypes, filterSearch, layoutAlgo]);

  // ── Zoom Controls ────────────────────────────────────────────────────────
  const handleZoomIn = () => setZoomLevel((p) => Math.min(p + 0.2, 3.0));
  const handleZoomOut = () => setZoomLevel((p) => Math.max(p - 0.2, 0.3));
  const handleResetZoom = () => {
    setZoomLevel(0.8);
    setPanOffset({ x: 0, y: 0 });
  };
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setZoomLevel((p) => Math.min(3.0, Math.max(0.3, p + (e.deltaY < 0 ? 0.1 : -0.1))));
  };

  // ── Drag / Pan ───────────────────────────────────────────────────────────
  const handleMouseDownCanvas = (e: React.MouseEvent) => {
    if (draggingNodeId) return;
    setIsPanning(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };
  const handleMouseDownNode = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setDraggingNodeId(nodeId);
    setDragStart({ x: e.clientX, y: e.clientY });
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingNodeId) {
      const dx = (e.clientX - dragStart.x) / zoomLevel;
      const dy = (e.clientY - dragStart.y) / zoomLevel;
      setDragStart({ x: e.clientX, y: e.clientY });
      setNodes((prev) => prev.map((n) => (n.id === draggingNodeId ? { ...n, x: n.x + dx, y: n.y + dy } : n)));
    } else if (isPanning) {
      setPanOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };
  const handleMouseUp = () => {
    setDraggingNodeId(null);
    setIsPanning(false);
  };

  // Direct connections for details panel
  const directConnections = React.useMemo(
    () => edges.filter((e) => e.from === selectedNode?.id || e.to === selectedNode?.id),
    [edges, selectedNode]
  );

  // Set of connected node IDs for highlighting
  const activeConnectedNodeIds = React.useMemo(() => {
    const activeId = hoveredNodeId || selectedNode?.id;
    if (!activeId) return null;
    const connected = new Set<string>([activeId]);
    edges.forEach((e) => {
      if (e.from === activeId) connected.add(e.to);
      if (e.to === activeId) connected.add(e.from);
    });
    return connected;
  }, [hoveredNodeId, selectedNode, edges]);

  // ── Mode Tab UI ───────────────────────────────────────────────────────────
  const MODES: { key: GraphMode; label: string; icon: React.ReactNode; desc: string }[] = [
    { key: 'global', label: 'Global Intelligence', icon: <PiGlobeHemisphereWest />, desc: 'Cross-case network: repeat offenders, cases, victims & officers' },
    { key: 'case', label: 'Case Network', icon: <PiFolder />, desc: 'Pick a specific FIR to see its full entity graph' },
    { key: 'accused', label: 'Accused-Centric', icon: <PiUserFocus />, desc: 'Search by accused name to see their full case web' },
  ];

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden">
      <Helmet>
        <title>Network Graph — CACIP</title>
        <meta name="description" content="Interactive relationship network graph connecting accused, victims, complainants, cases, officers, and courts across linked FIRs." />
      </Helmet>

      {/* ── Top Controls Bar ── */}
      <div className="border-b border-border bg-card shrink-0 z-10">
        {/* Mode Switcher Tabs */}
        <div className="flex items-center gap-0 px-4 pt-3 pb-0 border-b border-border/60">
          {MODES.map((m) => (
            <button
              key={m.key}
              onClick={() => setGraphMode(m.key)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
                graphMode === m.key
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <span className="text-base">{m.icon}</span>
              {m.label}
            </button>
          ))}
          <div className="flex-1" />
          {/* View Switcher */}
          <div className="flex bg-secondary rounded-md p-1 border border-border mb-1">
            <button
              onClick={() => setViewMode('graph')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors flex items-center gap-1.5 ${
                viewMode === 'graph' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <PiGraph className="h-3.5 w-3.5" /> Graph
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors flex items-center gap-1.5 ${
                viewMode === 'table' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <PiList className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        </div>

        {/* Layout & Declutter Sub-controls Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 flex-wrap bg-secondary/20">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Layout Algorithm Switcher */}
            <div className="flex items-center gap-1 bg-secondary rounded-lg p-1 border border-border">
              <span className="text-[11px] font-semibold text-muted-foreground px-2 flex items-center gap-1">
                <PiSliders className="text-xs" /> Structure:
              </span>
              <button
                onClick={() => setLayoutAlgo('organized-hubs')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  layoutAlgo === 'organized-hubs' ? 'bg-card text-primary shadow-sm font-bold' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Structured Case-Hub Grid (Cleanest layout — groups satellites around case hubs)"
              >
                Structured Hubs
              </button>
              <button
                onClick={() => setLayoutAlgo('physics')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  layoutAlgo === 'physics' ? 'bg-card text-primary shadow-sm font-bold' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Force-Directed Physics Simulation"
              >
                Physics
              </button>
              <button
                onClick={() => setLayoutAlgo('radial')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  layoutAlgo === 'radial' ? 'bg-card text-primary shadow-sm font-bold' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Concentric Radial Rings"
              >
                Radial
              </button>
            </div>

            {/* Entity Type Filter Checkboxes */}
            <div className="flex items-center gap-1.5 bg-secondary/60 rounded-lg px-2.5 py-1 border border-border">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">Types:</span>
              {['Case', 'Accused', 'Victim', 'Employee', 'Unit'].map((type) => (
                <label key={type} className="flex items-center gap-1 text-xs font-semibold cursor-pointer select-none px-1 hover:text-foreground">
                  <input
                    type="checkbox"
                    checked={enabledTypes[type] !== false}
                    onChange={(e) => setEnabledTypes((prev) => ({ ...prev, [type]: e.target.checked }))}
                    className="rounded border-border text-primary focus:ring-0 h-3.5 w-3.5"
                  />
                  <span style={{ color: enabledTypes[type] !== false ? NODE_COLOR[type] : 'var(--color-muted-foreground)' }}>
                    {type === 'Employee' ? 'Officer' : type}
                  </span>
                </label>
              ))}
            </div>

            {/* Enclosure & Label Toggles */}
            {layoutAlgo === 'organized-hubs' && (
              <button
                onClick={() => setShowClusterEnclosures((prev) => !prev)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                  showClusterEnclosures ? 'bg-primary/10 border-primary text-primary' : 'bg-secondary border-border text-muted-foreground'
                }`}
              >
                Cluster Cards {showClusterEnclosures ? 'ON' : 'OFF'}
              </button>
            )}

            <button
              onClick={() => setShowAllEdgeLabels((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                showAllEdgeLabels ? 'bg-primary/10 border-primary text-primary' : 'bg-secondary border-border text-muted-foreground'
              }`}
              title="Toggle relationship text labels on all edges"
            >
              <PiTextT className="text-sm" /> Edge Labels {showAllEdgeLabels ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Global Mode: Criminals Limit Selector */}
            {graphMode === 'global' && (
              <div className="flex items-center gap-1.5 bg-secondary/80 rounded-lg px-2 py-1 border border-border">
                <label className="text-[11px] font-semibold text-muted-foreground shrink-0">
                  Criminals:
                </label>
                <select
                  value={globalLimit}
                  onChange={(e) => setGlobalLimit(Number(e.target.value))}
                  className="bg-card border border-border rounded-md h-7 px-2 text-xs focus:outline-none text-primary font-bold"
                  title="Select max repeat offenders / criminals to display"
                >
                  <option value={3}>Top 3 (Ultra Clean ~15 Nodes)</option>
                  <option value={5}>Top 5 (Clean ~25 Nodes)</option>
                  <option value={10}>Top 10 (~45 Nodes)</option>
                  <option value={15}>Top 15 (~65 Nodes)</option>
                </select>
              </div>
            )}

            {/* Case mode dropdown */}
            {graphMode === 'case' && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider shrink-0">FIR:</label>
                <select
                  value={selectedCaseId}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
                  className="bg-secondary border border-border rounded-md h-8 px-2 text-sm focus:outline-none text-foreground font-medium"
                >
                  {caseOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      FIR #{c.caseNo} — {c.crimeNo}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Accused mode search input */}
            {graphMode === 'accused' && (
              <div className="flex items-center gap-2">
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
                  <input
                    type="text"
                    placeholder="Accused name..."
                    value={accusedSearchInput}
                    onChange={(e) => setAccusedSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setAccusedSearch(accusedSearchInput);
                    }}
                    className="bg-secondary border border-border rounded-md h-8 pl-8 pr-3 text-sm focus:outline-none text-foreground w-48"
                  />
                  {accusedSearchInput && (
                    <button
                      onClick={() => {
                        setAccusedSearchInput('');
                        setAccusedSearch('');
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <PiX className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setAccusedSearch(accusedSearchInput)}
                  className="h-8 px-3 bg-primary text-primary-foreground text-xs font-semibold rounded-md hover:bg-primary/90 transition-colors"
                >
                  Search
                </button>
              </div>
            )}

            {/* Search Filter */}
            <div className="relative">
              <PiMagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                type="text"
                placeholder="Search..."
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                className="bg-secondary border border-border rounded-md h-8 pl-8 pr-3 text-sm focus:outline-none text-foreground w-32"
              />
            </div>

            <button
              onClick={fetchNetwork}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 h-8 border border-border rounded-md text-xs text-foreground bg-secondary hover:bg-muted transition-colors font-semibold disabled:opacity-50"
            >
              <PiArrowClockwise className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      {nodes.length > 0 && <StatsBar nodes={nodes} edges={edges} />}

      {/* ── Main Canvas Area ── */}
      <div className="flex-1 flex overflow-hidden">
        {viewMode === 'graph' ? (
          <div
            className={`flex-1 relative bg-background overflow-hidden ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
            onMouseDown={handleMouseDownCanvas}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          >
            {/* Entity Legend */}
            <div className="absolute top-4 left-4 bg-card/95 backdrop-blur p-4 rounded-xl border border-border text-xs space-y-2 z-10 shadow-lg select-none">
              <div className="font-bold text-muted-foreground uppercase tracking-wider mb-2 text-[10px]">Entity Legend</div>
              {Object.entries(NODE_COLOR).map(([type, color]) => (
                <div key={type} className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-foreground">{type === 'Employee' ? 'Police Officer' : type}</span>
                </div>
              ))}
            </div>

            {/* Zoom Controls */}
            <div className="absolute bottom-6 left-4 bg-card/95 backdrop-blur rounded-xl border border-border p-1.5 z-10 shadow-lg flex items-center gap-1 select-none">
              <button onClick={handleZoomIn} className="p-1.5 hover:bg-secondary rounded text-foreground transition-colors" title="Zoom In">
                <PiPlusBold className="h-4 w-4" />
              </button>
              <span className="text-xs font-mono font-bold px-2 text-muted-foreground select-none">{Math.round(zoomLevel * 100)}%</span>
              <button onClick={handleZoomOut} className="p-1.5 hover:bg-secondary rounded text-foreground transition-colors" title="Zoom Out">
                <PiMinusBold className="h-4 w-4" />
              </button>
              <div className="h-4 w-px bg-border mx-1" />
              <button onClick={handleResetZoom} className="p-1.5 hover:bg-secondary rounded text-foreground transition-colors flex items-center gap-1 text-xs font-semibold">
                <PiCornersOut className="h-4 w-4" /> Reset
              </button>
            </div>

            {/* Loading & State overlays */}
            {loading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <PiArrowClockwise className="animate-spin h-8 w-8 text-primary" />
                <span className="text-sm font-medium">Constructing organized entity graph…</span>
              </div>
            ) : errorMsg ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-destructive">
                <PiWarningCircle className="h-10 w-10" />
                <span className="text-sm font-semibold">{errorMsg}</span>
                <button onClick={fetchNetwork} className="text-xs text-primary hover:underline font-semibold mt-1">
                  Try again
                </button>
              </div>
            ) : nodes.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <PiGraph className="h-10 w-10 opacity-30" />
                <span className="text-sm font-medium">No data matching active filters</span>
              </div>
            ) : (
              <svg width="100%" height="100%" viewBox="0 0 1600 1050" className="w-full h-full">
                <defs>
                  <marker id="arr" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-border)" />
                  </marker>
                  {Object.entries(EDGE_COLOR).map(([rel, color]) => (
                    <marker key={rel} id={`arr-${rel}`} viewBox="0 0 10 10" refX="22" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
                    </marker>
                  ))}
                  <style>{`
                    .edge-glow { stroke-dasharray: 6 5; animation: flowdash 2s linear infinite; }
                    @keyframes flowdash { to { stroke-dashoffset: -22; } }
                    .node-halo { animation: pulse-halo 2s ease-in-out infinite; }
                    @keyframes pulse-halo { 0%,100% { opacity: 0.2; r: 24px; } 50% { opacity: 0.45; r: 32px; } }
                  `}</style>
                </defs>

                <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoomLevel})`}>
                  {/* Render Cluster Enclosure Cards */}
                  {layoutAlgo === 'organized-hubs' && showClusterEnclosures &&
                    clusters.map((cl) => {
                      const isClusterHovered = cl.nodes.some((n) => n.id === hoveredNodeId || n.id === selectedNode?.id);
                      return (
                        <g key={cl.caseId} className="pointer-events-none transition-opacity duration-300">
                          <rect
                            x={cl.cx - 165}
                            y={cl.cy - 160}
                            width={330}
                            height={320}
                            rx={28}
                            fill={isClusterHovered ? 'var(--color-primary)' : '#3b82f6'}
                            fillOpacity={isClusterHovered ? 0.08 : 0.03}
                            stroke={isClusterHovered ? '#3b82f6' : 'var(--color-border)'}
                            strokeWidth={isClusterHovered ? 2 : 1}
                            strokeDasharray={isClusterHovered ? 'none' : '4 4'}
                          />
                          <text
                            x={cl.cx - 135}
                            y={cl.cy - 122}
                            fill="var(--color-muted-foreground)"
                            fontSize="10"
                            fontWeight="800"
                            className="select-none font-mono uppercase tracking-wider"
                          >
                            Case Cluster
                          </text>
                        </g>
                      );
                    })}

                  {/* Render Curved Bezier Edges */}
                  {edges.map((edge, idx) => {
                    const src = nodes.find((n) => n.id === edge.from);
                    const tgt = nodes.find((n) => n.id === edge.to);
                    if (!src || !tgt) return null;

                    const isHighlight =
                      hoveredNodeId === src.id ||
                      hoveredNodeId === tgt.id ||
                      selectedNode?.id === src.id ||
                      selectedNode?.id === tgt.id;

                    const isDimmed = activeConnectedNodeIds && !isHighlight;
                    const isCoAccused = edge.relationship === 'CO_ACCUSED';
                    const color = isHighlight ? getEdgeColor(edge.relationship) : isCoAccused ? '#f97316' : 'var(--color-border)';

                    // Use curved paths for co-accused links, straight or slight curves for case links
                    const curveFactor = isCoAccused ? 0.35 : 0.08;
                    const { path, midX, midY } = getCurvedPath(src.x, src.y, tgt.x, tgt.y, curveFactor);

                    return (
                      <g key={idx} opacity={isDimmed ? 0.06 : 1} style={{ transition: 'opacity 0.2s ease' }}>
                        <path
                          d={path}
                          fill="none"
                          stroke={color}
                          strokeWidth={isHighlight ? 3 : isCoAccused ? 2 : 1.2}
                          strokeOpacity={isHighlight ? 1 : isCoAccused ? 0.8 : 0.4}
                          strokeDasharray={isCoAccused ? '5 4' : 'none'}
                          className={isHighlight ? 'edge-glow' : ''}
                          markerEnd={`url(#arr-${edge.relationship})`}
                        />
                        {(isHighlight || showAllEdgeLabels || isCoAccused) && (
                          <text
                            x={midX}
                            y={midY - 4}
                            fill={color}
                            fontSize={isCoAccused ? '9.5' : '8.5'}
                            fontWeight="800"
                            textAnchor="middle"
                            className="select-none font-mono pointer-events-none"
                          >
                            {edge.relationship}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Render Badged Interactive Nodes */}
                  {nodes.map((node) => {
                    const isSelected = selectedNode?.id === node.id;
                    const isHovered = hoveredNodeId === node.id;
                    const isConnected = activeConnectedNodeIds?.has(node.id);
                    const isDimmed = activeConnectedNodeIds && !isConnected;

                    const color = getNodeColor(node.type);

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        onMouseDown={(e) => handleMouseDownNode(e, node.id)}
                        onClick={() => setSelectedNode(isSelected ? null : node)}
                        onMouseEnter={() => setHoveredNodeId(node.id)}
                        onMouseLeave={() => setHoveredNodeId(null)}
                        className="cursor-pointer"
                        style={{ userSelect: 'none', transition: 'opacity 0.2s ease' }}
                        opacity={isDimmed ? 0.12 : 1}
                      >
                        {/* Glow halo */}
                        {(isSelected || isHovered) && (
                          <circle r={28} fill={color} opacity="0.3" className="node-halo pointer-events-none" />
                        )}

                        {/* CASE HUB NODE (Diamond Card Badge) */}
                        {node.type === 'Case' ? (
                          <g>
                            <rect
                              x={-22}
                              y={-22}
                              width={44}
                              height={44}
                              fill={color}
                              transform="rotate(45)"
                              stroke="#ffffff"
                              strokeWidth={isSelected ? 3 : 1.5}
                              rx="6"
                            />
                            <text
                              textAnchor="middle"
                              dy="4"
                              fill="#ffffff"
                              fontSize="11"
                              fontWeight="900"
                              className="select-none font-sans pointer-events-none"
                            >
                              FIR
                            </text>
                          </g>
                        ) : node.type === 'Accused' ? (
                          /* ACCUSED NODE (Rounded Card) */
                          <g>
                            <rect
                              x={-16}
                              y={-16}
                              width={32}
                              height={32}
                              fill={color}
                              rx="8"
                              stroke="#ffffff"
                              strokeWidth={isSelected ? 3 : 1.5}
                            />
                            <circle r={5} cy={-2} fill="#ffffff" />
                            <path d="M -8,11 C -8,5 8,5 8,11" fill="#ffffff" />
                          </g>
                        ) : node.type === 'Employee' ? (
                          /* OFFICER NODE (Purple Shield Circle) */
                          <g>
                            <circle r={15} fill={color} stroke="#ffffff" strokeWidth={isSelected ? 3 : 1.5} />
                            <path d="M 0,-7 L 6,-3 L 6,3 C 6,7 0,10 0,10 C 0,10 -6,7 -6,3 L -6,-3 Z" fill="#ffffff" />
                          </g>
                        ) : node.type === 'Unit' ? (
                          /* UNIT NODE (Emerald Station Square) */
                          <g>
                            <rect x={-14} y={-14} width={28} height={28} fill={color} rx="4" stroke="#ffffff" strokeWidth={isSelected ? 3 : 1.5} />
                            <path d="M -7,6 L -7,-3 L 0,-8 L 7,-3 L 7,6 Z" fill="#ffffff" />
                          </g>
                        ) : (
                          /* VICTIM / OTHER NODE (Cyan Circle) */
                          <circle r={14} fill={color} stroke="#ffffff" strokeWidth={isSelected ? 3 : 1.5} />
                        )}

                        {/* Node Label Badge */}
                        <g transform={`translate(0, ${node.type === 'Case' ? 34 : 26})`}>
                          <rect
                            x={-Math.min(node.label.length * 4.2 + 8, 80)}
                            y={-10}
                            width={Math.min(node.label.length * 8.4 + 16, 160)}
                            height={20}
                            rx={10}
                            fill="var(--color-card)"
                            stroke={isSelected || isHovered ? color : 'var(--color-border)'}
                            strokeWidth={isSelected ? 2 : 1}
                            className="shadow-sm"
                          />
                          <text
                            y={3}
                            fill={isSelected || isHovered ? 'var(--color-foreground)' : 'var(--color-muted-foreground)'}
                            fontSize="10"
                            fontWeight={isSelected || isHovered ? '800' : '600'}
                            textAnchor="middle"
                            className="select-none pointer-events-none font-sans"
                          >
                            {node.label.length > 20 ? node.label.slice(0, 19) + '…' : node.label}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>
              </svg>
            )}
          </div>
        ) : (
          /* ── Table View ── */
          <div className="flex-1 bg-card overflow-auto p-6">
            <h2 className="text-base font-bold text-foreground mb-4">
              Entity Relationship Table
              <span className="ml-2 text-sm font-normal text-muted-foreground">({edges.length} edges)</span>
            </h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  <th className="px-4 py-3">Source Node</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Relationship</th>
                  <th className="px-4 py-3">Target Node</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {edges.slice(0, 300).map((edge, idx) => {
                  const src = nodes.find((n) => n.id === edge.from);
                  const tgt = nodes.find((n) => n.id === edge.to);
                  const relColor = getEdgeColor(edge.relationship);
                  return (
                    <tr key={idx} className="hover:bg-secondary/40 transition-colors">
                      <td className="px-4 py-2.5 font-semibold text-foreground">{src?.label || edge.from}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded border"
                          style={{
                            color: getNodeColor(src?.type ?? ''),
                            borderColor: getNodeColor(src?.type ?? '') + '44',
                            backgroundColor: getNodeColor(src?.type ?? '') + '18',
                          }}
                        >
                          {src?.type || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded" style={{ color: relColor, backgroundColor: relColor + '18' }}>
                          {edge.relationship}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-foreground">{tgt?.label || edge.to}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => {
                            if (src) setSelectedNode(src);
                            setViewMode('graph');
                          }}
                          className="text-xs text-primary hover:underline font-semibold"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Right Detail Panel ── */}
        <div className="w-80 border-l border-border bg-card flex flex-col shrink-0 z-10">
          {selectedNode ? (
            <>
              <div className="p-5 border-b border-border bg-secondary/30">
                <div className="flex items-start gap-3 mb-1">
                  <div className="w-4 h-4 rounded-sm shrink-0 mt-0.5" style={{ backgroundColor: getNodeColor(selectedNode.type) }} />
                  <div>
                    <h3 className="text-sm font-bold text-foreground leading-snug">{selectedNode.label}</h3>
                    <div className="text-[11px] text-muted-foreground font-medium mt-0.5">
                      {selectedNode.type === 'Employee' ? 'Police Officer' : selectedNode.type} Entity
                    </div>
                  </div>
                  <button onClick={() => setSelectedNode(null)} className="ml-auto text-muted-foreground hover:text-foreground">
                    <PiX className="h-4 w-4" />
                  </button>
                </div>

                {/* Node properties */}
                {selectedNode.properties && Object.keys(selectedNode.properties).length > 0 && (
                  <div className="mt-3 space-y-1">
                    {Object.entries(selectedNode.properties)
                      .filter(([, v]) => v !== null && v !== undefined && v !== false)
                      .slice(0, 6)
                      .map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                          <span className="text-foreground font-semibold font-mono">{String(v).slice(0, 30)}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                    Direct Connections ({directConnections.length})
                  </h4>
                  <div className="space-y-1.5">
                    {directConnections.slice(0, 15).map((e, idx) => {
                      const otherId = e.from === selectedNode.id ? e.to : e.from;
                      const otherNode = nodes.find((n) => n.id === otherId);
                      const isOutgoing = e.from === selectedNode.id;
                      const relColor = getEdgeColor(e.relationship);
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 p-2 rounded-lg bg-secondary border border-border cursor-pointer hover:border-primary/40 transition-colors"
                          onClick={() => otherNode && setSelectedNode(otherNode)}
                        >
                          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: getNodeColor(otherNode?.type ?? '') }} />
                          <span className="text-[11px] font-semibold text-foreground truncate flex-1">{otherNode?.label || otherId}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[8px] font-mono font-bold uppercase" style={{ color: relColor }}>
                              {isOutgoing ? '→' : '←'} {e.relationship}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {directConnections.length > 15 && (
                      <p className="text-[10px] text-muted-foreground text-center pt-1">+{directConnections.length - 15} more connections</p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-border">
                  <button
                    onClick={() => setLocation(`/case/search?q=${encodeURIComponent(selectedNode.label)}`)}
                    className="w-full py-2 px-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
                  >
                    <PiArrowSquareOut /> Inspect in Case Search
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-3">
              <PiGraph className="h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground font-medium">Click any node to inspect its relationships</p>
              <p className="text-xs text-muted-foreground/70">Drag nodes to rearrange · Scroll to zoom · Drag canvas to pan</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
