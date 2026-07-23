import React from "react";
import { 
  FileText, UserX, HeartPulse, BadgeCheck, CreditCard, 
  Car, Phone, ShieldAlert, ArrowRight, ExternalLink, 
  AlertTriangle, CheckCircle2, ChevronRight, Hash
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface NetworkNode {
  id: string;
  label: string;
  type: "case" | "accused" | "victim" | "officer" | "account" | "vehicle" | "phone";
  risk?: "high" | "medium" | "low";
  riskScore?: number;
  details?: {
    station?: string;
    section?: string;
    address?: string;
    bank?: string;
    phoneNo?: string;
    vehicleNo?: string;
    status?: string;
  };
}

export interface NetworkEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

interface NetworkCardViewProps {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  onSelectNode: (node: NetworkNode) => void;
  selectedNodeId?: string | null;
  searchQuery: string;
  selectedType: string;
}

export const NetworkCardView: React.FC<NetworkCardViewProps> = ({
  nodes,
  edges,
  onSelectNode,
  selectedNodeId,
  searchQuery,
  selectedType
}) => {
  // Filter nodes based on search query and type filter
  const filteredNodes = nodes.filter(node => {
    const matchesSearch = searchQuery === "" || 
      node.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (node.details?.station && node.details.station.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (node.details?.section && node.details.section.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = selectedType === "all" || node.type === selectedType;
    return matchesSearch && matchesType;
  });

  // Helper to find connected nodes
  const getConnectedNodes = (sourceId: string, labelFilter?: string) => {
    const connectedIds = edges
      .filter(e => e.source === sourceId || e.target === sourceId)
      .filter(e => !labelFilter || e.label.toLowerCase().includes(labelFilter.toLowerCase()))
      .map(e => e.source === sourceId ? e.target : e.source);

    return nodes.filter(n => connectedIds.includes(n.id));
  };

  // Group by Cases
  const caseNodes = filteredNodes.filter(n => n.type === "case");
  const standaloneNodes = filteredNodes.filter(n => n.type !== "case" && !edges.some(e => e.source === n.id || e.target === n.id));

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "case":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "accused":
        return <UserX className="h-4 w-4 text-red-500" />;
      case "victim":
        return <HeartPulse className="h-4 w-4 text-emerald-500" />;
      case "officer":
        return <BadgeCheck className="h-4 w-4 text-purple-500" />;
      case "account":
        return <CreditCard className="h-4 w-4 text-amber-500" />;
      case "vehicle":
        return <Car className="h-4 w-4 text-cyan-500" />;
      case "phone":
        return <Phone className="h-4 w-4 text-indigo-500" />;
      default:
        return <Hash className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getRiskBadge = (risk?: string) => {
    if (!risk) return null;
    if (risk === "high") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-red-500/10 text-red-500 border border-red-500/20">
          <AlertTriangle className="h-3 w-3" /> High Risk
        </span>
      );
    }
    if (risk === "medium") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
          <AlertTriangle className="h-3 w-3" /> Medium Risk
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
        <CheckCircle2 className="h-3 w-3" /> Low Risk
      </span>
    );
  };

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {caseNodes.length === 0 && standaloneNodes.length === 0 && (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <ShieldAlert className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-semibold">No Matching Entities Found</h3>
          <p className="text-sm text-muted-foreground mt-1">Try adjusting your search query or entity category filters.</p>
        </div>
      )}

      {/* Case Cluster Visual Cards */}
      {caseNodes.map(caseNode => {
        const accusedList = getConnectedNodes(caseNode.id).filter(n => n.type === "accused");
        const victimList = getConnectedNodes(caseNode.id).filter(n => n.type === "victim");
        const officerList = getConnectedNodes(caseNode.id).filter(n => n.type === "officer");
        
        // Secondary connections from accused
        const accusedIds = accusedList.map(a => a.id);
        const assetsList = nodes.filter(n => 
          (n.type === "account" || n.type === "vehicle" || n.type === "phone") &&
          edges.some(e => (accusedIds.includes(e.source) && e.target === n.id) || (accusedIds.includes(e.target) && e.source === n.id))
        );

        const isSelected = selectedNodeId === caseNode.id;

        return (
          <div 
            key={caseNode.id}
            className={`bg-card border rounded-xl overflow-hidden shadow-sm transition-all duration-200 ${
              isSelected ? "ring-2 ring-primary border-primary shadow-md" : "border-border hover:border-primary/50"
            }`}
          >
            {/* Case Header */}
            <div className="p-5 border-b border-border bg-gradient-to-r from-blue-500/5 via-transparent to-transparent flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base tracking-tight">{caseNode.label}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 font-medium border border-blue-500/20">
                      {caseNode.details?.status || "Under Investigation"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {caseNode.details?.station || "Koramangala PS"} &bull; {caseNode.details?.section || "IPC 379 / IPC 420"}
                  </p>
                </div>
              </div>

              <Button 
                variant={isSelected ? "default" : "outline"} 
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => onSelectNode(caseNode)}
              >
                Inspect Case Network
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Visual Relationship Columns */}
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Column 1: Investigating Officers & Victims */}
              <div className="space-y-4">
                {/* Officers */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                    <BadgeCheck className="h-3.5 w-3.5 text-purple-500" /> Investigating Officers
                  </h4>
                  <div className="space-y-2">
                    {officerList.length > 0 ? (
                      officerList.map(officer => (
                        <div 
                          key={officer.id}
                          onClick={() => onSelectNode(officer)}
                          className={`p-3 rounded-lg border bg-background/50 hover:bg-accent/50 cursor-pointer transition-colors flex items-center justify-between ${
                            selectedNodeId === officer.id ? "border-purple-500 ring-1 ring-purple-500" : "border-border"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                              <BadgeCheck className="h-4 w-4 text-purple-500" />
                            </div>
                            <div>
                              <p className="text-sm font-medium leading-tight">{officer.label}</p>
                              <p className="text-[11px] text-muted-foreground mt-0.5">{officer.details?.station || "Investigator"}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-muted rounded text-muted-foreground">
                            {officer.id}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground italic py-2">No officer assigned</p>
                    )}
                  </div>
                </div>

                {/* Victims */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                    <HeartPulse className="h-3.5 w-3.5 text-emerald-500" /> Complainant / Victims
                  </h4>
                  <div className="space-y-2">
                    {victimList.length > 0 ? (
                      victimList.map(victim => (
                        <div 
                          key={victim.id}
                          onClick={() => onSelectNode(victim)}
                          className={`p-3 rounded-lg border bg-background/50 hover:bg-accent/50 cursor-pointer transition-colors flex items-center justify-between ${
                            selectedNodeId === victim.id ? "border-emerald-500 ring-1 ring-emerald-500" : "border-border"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                              <HeartPulse className="h-4 w-4 text-emerald-500" />
                            </div>
                            <div>
                              <p className="text-sm font-medium leading-tight">{victim.label}</p>
                              <p className="text-[11px] text-muted-foreground mt-0.5">{victim.details?.address || "Victim"}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-muted rounded text-muted-foreground">
                            {victim.id}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground italic py-2">No victim record attached</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Column 2: Primary Accused / Suspects */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                  <UserX className="h-3.5 w-3.5 text-red-500" /> Accused & Suspects ({accusedList.length})
                </h4>
                {accusedList.length > 0 ? (
                  accusedList.map(accused => (
                    <div 
                      key={accused.id}
                      onClick={() => onSelectNode(accused)}
                      className={`p-3.5 rounded-lg border bg-background hover:bg-accent/50 cursor-pointer transition-all ${
                        selectedNodeId === accused.id ? "border-red-500 ring-1 ring-red-500 bg-red-500/5" : "border-border hover:border-red-500/30"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                            <UserX className="h-4 w-4 text-red-500" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground leading-tight">{accused.label}</p>
                            <p className="text-[11px] text-muted-foreground">{accused.details?.address || "Primary Suspect"}</p>
                          </div>
                        </div>
                        {getRiskBadge(accused.risk)}
                      </div>

                      {accused.riskScore !== undefined && (
                        <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Risk Level Score:</span>
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-muted h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  accused.riskScore > 75 ? "bg-red-500" : accused.riskScore > 40 ? "bg-amber-500" : "bg-emerald-500"
                                }`} 
                                style={{ width: `${accused.riskScore}%` }} 
                              />
                            </div>
                            <span className="font-mono font-semibold">{accused.riskScore}/100</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground italic py-2">No suspects currently connected</p>
                )}
              </div>

              {/* Column 3: Linked Financial & Technical Intelligence */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-amber-500" /> Linked Accounts & Technical Trail
                </h4>
                {assetsList.length > 0 ? (
                  assetsList.map(asset => (
                    <div 
                      key={asset.id}
                      onClick={() => onSelectNode(asset)}
                      className={`p-3 rounded-lg border bg-background/50 hover:bg-accent/50 cursor-pointer transition-colors flex items-center justify-between ${
                        selectedNodeId === asset.id ? "border-amber-500 ring-1 ring-amber-500" : "border-border"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                          {getTypeIcon(asset.type)}
                        </div>
                        <div>
                          <p className="text-sm font-medium leading-tight">{asset.label}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {asset.type === "account" ? (asset.details?.bank || "Bank Account") :
                             asset.type === "vehicle" ? (asset.details?.vehicleNo || "Vehicle Reg") :
                             (asset.details?.phoneNo || "Cell Connection")}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-muted rounded text-muted-foreground border">
                        {asset.type}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground italic py-2">No financial or technical links recorded</p>
                )}
              </div>

            </div>
          </div>
        );
      })}

      {/* Standalone / Filtered Entities Section */}
      {standaloneNodes.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Other Filtered Entities ({standaloneNodes.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {standaloneNodes.map(node => (
              <div 
                key={node.id}
                onClick={() => onSelectNode(node)}
                className={`p-3 rounded-lg border bg-background hover:bg-accent/50 cursor-pointer transition-colors flex items-center gap-3 ${
                  selectedNodeId === node.id ? "border-primary ring-1 ring-primary" : "border-border"
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  {getTypeIcon(node.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{node.label}</p>
                  <p className="text-[11px] text-muted-foreground capitalize">{node.type}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
