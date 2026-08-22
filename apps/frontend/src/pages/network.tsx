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
  PiHandGrabbing,
  PiArrowSquareOut
} from 'react-icons/pi';
import { casesApi, graphApi } from '@/lib/api';
import { useLocation } from 'wouter';

interface NodeItem {
  id: string;
  label: string;
  type: 'Accused' | 'Victim' | 'Complainant' | 'Case' | 'Employee' | string;
  x: number;
  y: number;
  properties?: Record<string, any>;
}

interface EdgeItem {
  from: string;
  to: string;
  relationship: string;
  properties?: Record<string, any>;
}

export default function NetworkGraph() {
  const [, setLocation] = useLocation();

  const [viewMode, setViewMode] = React.useState<'graph' | 'table'>('graph');
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCaseId, setSelectedCaseId] = React.useState<string>('all');
  const [caseOptions, setCaseOptions] = React.useState<Array<{ id: string | number; crimeNo: string; caseNo: string }>>([
    { id: 'all', crimeNo: 'Global Network Graph', caseNo: 'ALL' }
  ]);

  const [loading, setLoading] = React.useState(true);
  const [nodes, setNodes] = React.useState<NodeItem[]>([]);
  const [edges, setEdges] = React.useState<EdgeItem[]>([]);
  const [selectedNode, setSelectedNode] = React.useState<NodeItem | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = React.useState<string | null>(null);

  // Zoom & Pan state
  const [zoomLevel, setZoomLevel] = React.useState<number>(1.0);
  const [panOffset, setPanOffset] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Dragging state
  const [draggingNodeId, setDraggingNodeId] = React.useState<string | null>(null);
  const [isPanning, setIsPanning] = React.useState<boolean>(false);
  const [dragStart, setDragStart] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const svgRef = React.useRef<SVGSVGElement | null>(null);

  // 1. Fetch available cases for selection
  React.useEffect(() => {
    const fetchCasesList = async () => {
      try {
        const res = await casesApi.list({ limit: 30 });
        const list = res.data || [];
        const options = [
          { id: 'all', crimeNo: 'All Entities Graph (Full Network)', caseNo: 'ALL' },
          ...list.map((c: any) => ({
            id: String(c.caseMasterId),
            crimeNo: c.crimeNo,
            caseNo: c.caseNo
          }))
        ];
        setCaseOptions(options);
      } catch (err) {
        console.error('[Network] Failed to load cases list:', err);
      }
    };
    fetchCasesList();
  }, []);

  // 2. Fetch network graph for selected case or global graph
  const fetchNetwork = React.useCallback(async () => {
    if (!selectedCaseId) return;
    setLoading(true);
    try {
      let rawNodes: any[] = [];
      let rawEdges: EdgeItem[] = [];

      if (selectedCaseId === 'all') {
        const res = await graphApi.query({ query: 'MATCH (n) RETURN n' });
        const resData = (res as any)?.results ?? res;
        rawNodes = resData.nodes || [];
        rawEdges = resData.edges || [];
      } else {
        const data = await casesApi.getNetwork(selectedCaseId);
        rawNodes = data.nodes || [];
        rawEdges = data.edges || [];
      }

      // Calculate initial radial layout positions
      const width = 800;
      const height = 500;
      const centerX = width / 2;
      const centerY = height / 2;

      const caseNodes = rawNodes.filter(n => n.type === 'Case');
      const nonCaseNodes = rawNodes.filter(n => n.type !== 'Case');

      const positionedNodes: NodeItem[] = rawNodes.map((n, idx) => {
        if (selectedCaseId !== 'all' && n.type === 'Case') {
          return { ...n, x: centerX, y: centerY };
        }
        
        // Multi-ring distribution for global or multi-node view
        const isCase = n.type === 'Case';
        const ringRadius = isCase ? 120 : 220;
        const groupList = isCase ? caseNodes : nonCaseNodes;
        const indexInGroup = groupList.findIndex(item => item.id === n.id);
        const totalInGroup = Math.max(groupList.length, 1);
        const angle = (indexInGroup / totalInGroup) * 2 * Math.PI - Math.PI / 2;

        return {
          ...n,
          x: Math.round(centerX + ringRadius * Math.cos(angle)),
          y: Math.round(centerY + ringRadius * Math.sin(angle)),
        };
      });

      setNodes(positionedNodes);
      setEdges(rawEdges);
      setZoomLevel(0.85);
      setPanOffset({ x: 0, y: 0 });

      if (positionedNodes.length > 0) {
        setSelectedNode(positionedNodes[0]);
      }
    } catch (err) {
      console.error('[Network] Failed to fetch network graph:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedCaseId]);

  React.useEffect(() => {
    fetchNetwork();
  }, [fetchNetwork]);

  // Zoom Controls
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.2, 2.5));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.2, 0.4));
  const handleResetZoom = () => {
    setZoomLevel(1.0);
    setPanOffset({ x: 0, y: 0 });
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoomLevel(prev => Math.min(prev + 0.1, 2.5));
    } else {
      setZoomLevel(prev => Math.max(prev - 0.1, 0.4));
    }
  };

  // Dragging Node / Pan Canvas logic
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

      setNodes(prev => prev.map(node => {
        if (node.id === draggingNodeId) {
          return { ...node, x: node.x + dx, y: node.y + dy };
        }
        return node;
      }));
    } else if (isPanning) {
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setDraggingNodeId(null);
    setIsPanning(false);
  };

  // Filter nodes based on search keyword
  const filteredNodes = nodes.filter(n => 
    n.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredNodeIds = new Set(filteredNodes.map(n => n.id));
  const filteredEdges = edges.filter(e => filteredNodeIds.has(e.from) && filteredNodeIds.has(e.to));

  // Direct connections for selected node
  const directConnections = edges.filter(e => e.from === selectedNode?.id || e.to === selectedNode?.id);

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'Accused': return '#ff6161';
      case 'Victim': return '#57c1ff';
      case 'Complainant': return '#ffc533';
      case 'Case': return '#3b82f6';
      case 'Employee': return '#a78bfa';
      default: return '#9c9c9d';
    }
  };

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden">
      <Helmet>
        <title>Network Graph — CACIP</title>
        <meta name="description" content="Interactive relationship network graph connecting accused, victims, complainants, cases, officers, and courts across linked FIRs." />
        <meta property="og:title" content="Network Graph — CACIP" />
        <meta property="og:description" content="Explore entity relationship networks across Karnataka State Police case records." />
      </Helmet>

      {/* Top Controls Bar */}
      <div className="h-16 border-b border-border bg-card flex items-center justify-between px-6 shrink-0 z-10">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Entity Search Input */}
          <div className="relative w-64">
            <PiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Filter entity node..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-secondary border border-border rounded-md h-9 pl-9 pr-3 text-sm focus:outline-none focus:border-primary text-foreground font-medium"
            />
          </div>

          {/* Case Selector Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Target Case:</label>
            <select
              value={selectedCaseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              className="bg-secondary border border-border rounded-md h-9 px-3 text-sm focus:outline-none text-foreground font-medium"
            >
              {caseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  FIR #{c.caseNo} ({c.crimeNo})
                </option>
              ))}
            </select>
          </div>

          <button 
            onClick={fetchNetwork}
            className="flex items-center gap-2 px-3 py-1.5 border border-border rounded-md text-sm text-foreground bg-secondary hover:bg-muted transition-colors font-medium"
          >
            <PiArrowClockwise className={loading ? 'animate-spin' : ''} />
            Refresh Network
          </button>
        </div>

        {/* View Switcher Buttons (Graph vs Table) */}
        <div className="flex bg-secondary rounded-md p-1 border border-border">
          <button 
            onClick={() => setViewMode('graph')}
            className={`px-3.5 py-1.5 text-sm font-semibold rounded transition-colors flex items-center gap-2 ${
              viewMode === 'graph' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PiGraph className="h-4 w-4" /> Graph
          </button>
          <button 
            onClick={() => setViewMode('table')}
            className={`px-3.5 py-1.5 text-sm font-semibold rounded transition-colors flex items-center gap-2 ${
              viewMode === 'table' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PiList className="h-4 w-4" /> Table
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main View Area: Graph SVG OR Relationship Table */}
        {viewMode === 'graph' ? (
          <div 
            className={`flex-1 relative bg-background overflow-hidden flex items-center justify-center ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
            onMouseDown={handleMouseDownCanvas}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
          >
            {/* Entity Legend */}
            <div className="absolute top-4 left-4 bg-card/90 backdrop-blur p-4 rounded-lg border border-border text-xs space-y-2.5 z-10 shadow-lg select-none">
              <div className="font-semibold text-muted-foreground uppercase tracking-wider mb-2">Entity Legend</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 bg-[#ff6161] rounded-sm"></div> Accused</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 bg-[#57c1ff] rounded-full"></div> Victim</div>
              <div className="flex items-center gap-3"><div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[10px] border-b-[#ffc533]"></div> Complainant</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 bg-[#3b82f6] rotate-45"></div> Case Node</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 bg-[#a78bfa] rounded-full"></div> Police Officer</div>
            </div>

            {/* Floating Zoom & Pan Controls */}
            <div className="absolute bottom-6 left-6 bg-card/90 backdrop-blur rounded-lg border border-border p-1.5 z-10 shadow-lg flex items-center gap-1">
              <button 
                onClick={handleZoomIn} 
                className="p-2 hover:bg-secondary rounded text-foreground transition-colors"
                title="Zoom In (+)"
              >
                <PiPlusBold className="h-4 w-4" />
              </button>
              <span className="text-xs font-semibold px-2 text-muted-foreground font-mono select-none">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button 
                onClick={handleZoomOut} 
                className="p-2 hover:bg-secondary rounded text-foreground transition-colors"
                title="Zoom Out (-)"
              >
                <PiMinusBold className="h-4 w-4" />
              </button>
              <div className="h-4 w-px bg-border my-auto mx-1" />
              <button 
                onClick={handleResetZoom} 
                className="p-2 hover:bg-secondary rounded text-foreground transition-colors flex items-center gap-1 text-xs font-medium"
                title="Reset View"
              >
                <PiCornersOut className="h-4 w-4" /> Reset
              </button>
            </div>

            {/* Interactive SVG Canvas */}
            {loading ? (
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <PiArrowClockwise className="animate-spin h-5 w-5" />
                Constructing backend entity graph...
              </div>
            ) : (
              <div className="w-full h-full relative overflow-hidden">
                <svg 
                  ref={svgRef}
                  width="100%" 
                  height="100%" 
                  viewBox="0 0 800 500" 
                  className="w-full h-full"
                >
                  <defs>
                    <marker id="arrow" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-border)" />
                    </marker>
                    {/* Animated Stroke Dash Effect for Flowing Signals */}
                    <style>{`
                      .edge-pulse {
                        stroke-dasharray: 6 6;
                        animation: dash 2.5s linear infinite;
                      }
                      @keyframes dash {
                        to { stroke-dashoffset: -24; }
                      }
                    `}</style>
                  </defs>

                  {/* Transformed Canvas Container for Pan & Zoom */}
                  <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoomLevel})`} style={{ transformOrigin: 'center' }}>
                    {/* Render Relationship Edges */}
                    {filteredEdges.map((edge, idx) => {
                      const source = nodes.find(n => n.id === edge.from);
                      const target = nodes.find(n => n.id === edge.to);
                      if (!source || !target) return null;

                      const isHighlight = hoveredNodeId === source.id || hoveredNodeId === target.id || 
                                         selectedNode?.id === source.id || selectedNode?.id === target.id;

                      const midX = (source.x + target.x) / 2;
                      const midY = (source.y + target.y) / 2;

                      return (
                        <g key={idx}>
                          <line 
                            x1={source.x} 
                            y1={source.y} 
                            x2={target.x} 
                            y2={target.y} 
                            stroke={isHighlight ? 'var(--color-primary)' : 'var(--color-border)'} 
                            strokeWidth={isHighlight ? 2.5 : 1.5}
                            className={isHighlight ? 'edge-pulse' : ''}
                            markerEnd="url(#arrow)"
                          />
                          <text 
                            x={midX} 
                            y={midY - 6} 
                            fill={isHighlight ? 'var(--color-foreground)' : 'var(--color-muted-foreground)'} 
                            fontSize="9" 
                            fontWeight="700"
                            textAnchor="middle"
                            className="select-none font-mono"
                          >
                            {edge.relationship}
                          </text>
                        </g>
                      );
                    })}

                    {/* Render Interactive Entity Nodes */}
                    {filteredNodes.map((node) => {
                      const isSelected = selectedNode?.id === node.id;
                      const isHovered = hoveredNodeId === node.id;
                      const isDragging = draggingNodeId === node.id;
                      const color = getNodeColor(node.type);

                      return (
                        <g 
                          key={node.id} 
                          transform={`translate(${node.x}, ${node.y})`}
                          onMouseDown={(e) => handleMouseDownNode(e, node.id)}
                          onClick={() => setSelectedNode(node)}
                          onMouseEnter={() => setHoveredNodeId(node.id)}
                          onMouseLeave={() => setHoveredNodeId(null)}
                          className={`cursor-grab active:cursor-grabbing transition-shadow ${isDragging ? 'scale-110' : ''}`}
                        >
                          {/* Hover pulse halo */}
                          {(isSelected || isHovered) && (
                            <circle r="28" fill={color} opacity="0.25" className="animate-pulse" />
                          )}

                          {/* Node Shape */}
                          {node.type === 'Case' ? (
                            <rect x="-14" y="-14" width="28" height="28" fill={color} transform="rotate(45)" stroke="#ffffff" strokeWidth={isSelected ? 2.5 : 1} />
                          ) : node.type === 'Accused' ? (
                            <rect x="-14" y="-14" width="28" height="28" rx="5" fill={color} stroke="#ffffff" strokeWidth={isSelected ? 2.5 : 1} />
                          ) : node.type === 'Complainant' ? (
                            <polygon points="0,-16 -14,12 14,12" fill={color} stroke="#ffffff" strokeWidth={isSelected ? 2.5 : 1} />
                          ) : (
                            <circle r="14" fill={color} stroke="#ffffff" strokeWidth={isSelected ? 2.5 : 1} />
                          )}

                          <text 
                            y="32" 
                            fill="var(--color-foreground)" 
                            fontSize="11" 
                            fontWeight={isSelected ? "700" : "500"} 
                            textAnchor="middle"
                            className="select-none font-sans pointer-events-none"
                          >
                            {node.label}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>
            )}
          </div>
        ) : (
          /* Table View Mode */
          <div className="flex-1 bg-card overflow-auto p-6">
            <h2 className="text-base font-semibold text-foreground mb-4">Entity Relationship Table</h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <th className="px-4 py-3">Source Node</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Relationship</th>
                  <th className="px-4 py-3">Target Node</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filteredEdges.map((edge, idx) => {
                  const source = nodes.find(n => n.id === edge.from);
                  const target = nodes.find(n => n.id === edge.to);
                  return (
                    <tr key={idx} className="hover:bg-secondary/40 transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground">{source?.label || edge.from}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded border border-border bg-secondary">
                          {source?.type || 'Entity'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-primary font-bold">{edge.relationship}</td>
                      <td className="px-4 py-3 font-semibold text-foreground">{target?.label || edge.to}</td>
                      <td className="px-4 py-3 text-right">
                        <button 
                          onClick={() => {
                            if (source) setSelectedNode(source);
                            setViewMode('graph');
                          }}
                          className="text-xs text-primary hover:underline font-medium"
                        >
                          Inspect on Graph
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Right Details Panel */}
        <div className="w-80 border-l border-border bg-card flex flex-col shrink-0 z-10">
          {selectedNode ? (
            <>
              <div className="p-5 border-b border-border bg-secondary/40">
                <div className="flex items-center gap-3 mb-1">
                  <div 
                    className="w-4 h-4 rounded-sm shrink-0" 
                    style={{ backgroundColor: getNodeColor(selectedNode.type) }}
                  />
                  <h3 className="text-base font-bold text-foreground truncate">{selectedNode.label}</h3>
                </div>
                <div className="text-xs text-muted-foreground font-medium mt-1">
                  {selectedNode.type} Entity • Node ID: {selectedNode.id}
                </div>
              </div>

              <div className="p-5 space-y-6 flex-1 overflow-y-auto">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Direct Connections ({directConnections.length})</h4>
                  <div className="space-y-2">
                    {directConnections.map((e, idx) => {
                      const otherId = e.from === selectedNode.id ? e.to : e.from;
                      const otherNode = nodes.find(n => n.id === otherId);
                      return (
                        <div key={idx} className="flex items-center justify-between p-2.5 rounded bg-secondary border border-border">
                          <div className="flex items-center gap-2 truncate">
                            <div 
                              className="w-2.5 h-2.5 rounded-full shrink-0" 
                              style={{ backgroundColor: getNodeColor(otherNode?.type || '') }}
                            />
                            <span className="text-xs font-semibold text-foreground truncate">{otherNode?.label || otherId}</span>
                          </div>
                          <span className="text-[10px] font-mono text-primary font-bold uppercase">{e.relationship}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <button 
                    onClick={() => setLocation(`/case/search?q=${encodeURIComponent(selectedNode.label)}`)}
                    className="w-full py-2 px-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold rounded-md shadow-sm transition-colors flex items-center justify-center gap-1.5"
                  >
                    <PiArrowSquareOut /> Inspect Cases in Search
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-muted-foreground text-sm flex items-center justify-center h-full">
              Click or drag any node on the graph to inspect entity relationships.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
