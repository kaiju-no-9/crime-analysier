import React, { useState, useEffect } from "react";
import { Search, Plus, Trash2, MoreHorizontal, ChevronRight } from "lucide-react";

export interface WatchlistScrip {
  symbol: string;
  exchange: "NSE" | "BSE" | "KSP";
  ltp: number;
  change: number;
  changePercent: number;
  tickState?: "up" | "down" | null;
}

interface MarketwatchProps {
  onOpenOrder: (symbol: string, type: "buy" | "sell", price: number) => void;
}

const INITIAL_WATCHLISTS: Record<number, WatchlistScrip[]> = {
  1: [
    { symbol: "RELIANCE", exchange: "NSE", ltp: 2450.75, change: 12.30, changePercent: 0.50 },
    { symbol: "INFY", exchange: "NSE", ltp: 1540.20, change: -8.40, changePercent: -0.54 },
    { symbol: "TCS", exchange: "NSE", ltp: 3890.10, change: 25.60, changePercent: 0.66 },
    { symbol: "HDFCBANK", exchange: "NSE", ltp: 1680.50, change: -3.10, changePercent: -0.18 },
    { symbol: "CASE-1044/26", exchange: "KSP", ltp: 88.00, change: 5.20, changePercent: 6.28 },
    { symbol: "CASE-1051/26", exchange: "KSP", ltp: 65.00, change: -2.10, changePercent: -3.13 },
    { symbol: "RAKESH GOWDA", exchange: "KSP", ltp: 92.50, change: 8.00, changePercent: 9.46 }
  ],
  2: [
    { symbol: "SBIN", exchange: "NSE", ltp: 785.40, change: 4.20, changePercent: 0.54 },
    { symbol: "ICICIBANK", exchange: "NSE", ltp: 1120.80, change: -1.50, changePercent: -0.13 },
    { symbol: "KOTAKBANK", exchange: "NSE", ltp: 1740.00, change: 11.20, changePercent: 0.65 }
  ],
  3: [],
  4: [],
  5: []
};

export const Marketwatch: React.FC<MarketwatchProps> = ({ onOpenOrder }) => {
  const [activeTab, setActiveTab] = useState<number>(1);
  const [watchlists, setWatchlists] = useState(INITIAL_WATCHLISTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);

  // Live Tick Simulation per §7 / §13.1
  useEffect(() => {
    const interval = setInterval(() => {
      setWatchlists(prev => {
        const currentList = prev[activeTab] || [];
        if (currentList.length === 0) return prev;

        const randomIndex = Math.floor(Math.random() * currentList.length);
        const scrip = currentList[randomIndex];
        const delta = (Math.random() - 0.48) * 4;
        const newLtp = Math.max(1, Number((scrip.ltp + delta).toFixed(2)));
        const newChange = Number((scrip.change + delta).toFixed(2));
        const newPercent = Number(((newChange / scrip.ltp) * 100).toFixed(2));

        const updatedList = currentList.map((item, idx) => {
          if (idx === randomIndex) {
            return {
              ...item,
              ltp: newLtp,
              change: newChange,
              changePercent: newPercent,
              tickState: delta >= 0 ? ("up" as const) : ("down" as const)
            };
          }
          return item;
        });

        return { ...prev, [activeTab]: updatedList };
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [activeTab]);

  const currentScrips = (watchlists[activeTab] || []).filter(s =>
    searchQuery === "" || s.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-[300px] h-full flex flex-col border-r border-border bg-sidebar shrink-0 select-none font-sans text-xs">
      
      {/* Search Input Bar */}
      <div className="p-2 border-b border-border bg-card">
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search eg: infy, bse, nifty..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-7 bg-background border border-border rounded px-2.5 pl-8 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {/* Watchlist Header Tabs (1 2 3 4 5) */}
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-2 py-1 text-[11px] font-semibold text-muted-foreground">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(tabNum => (
            <button
              key={tabNum}
              onClick={() => setActiveTab(tabNum)}
              className={`w-6 h-6 rounded flex items-center justify-center transition-all ${
                activeTab === tabNum
                  ? "bg-primary text-primary-foreground font-bold shadow-sm"
                  : "hover:bg-muted hover:text-foreground"
              }`}
            >
              {tabNum}
            </button>
          ))}
        </div>
        <span className="text-[10px] text-muted-foreground font-mono">
          {currentScrips.length} / 50
        </span>
      </div>

      {/* Scrips List */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/60">
        {currentScrips.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground text-xs">
            No scrips in Watchlist {activeTab}
          </div>
        ) : (
          currentScrips.map(scrip => {
            const isHovered = hoveredSymbol === scrip.symbol;
            const isPositive = scrip.change >= 0;

            return (
              <div
                key={scrip.symbol}
                onMouseEnter={() => setHoveredSymbol(scrip.symbol)}
                onMouseLeave={() => setHoveredSymbol(null)}
                className={`h-[32px] px-3 flex items-center justify-between transition-colors relative cursor-pointer ${
                  scrip.tickState === "up" ? "tick-up" : scrip.tickState === "down" ? "tick-down" : ""
                } ${isHovered ? "bg-accent/70" : "hover:bg-muted/50"}`}
              >
                {/* Left: Symbol & Exchange Tag */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`font-semibold text-xs truncate ${isPositive ? "text-foreground" : "text-foreground"}`}>
                    {scrip.symbol}
                  </span>
                  <span className="text-[9px] font-mono uppercase px-1 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                    {scrip.exchange}
                  </span>
                </div>

                {/* Hover Quick Actions ([B] Buy / [S] Sell) */}
                {isHovered ? (
                  <div className="flex items-center gap-1 animate-in fade-in duration-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenOrder(scrip.symbol, "buy", scrip.ltp);
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-bold text-white bg-[#387ED1] hover:bg-[#2D66AC] dark:bg-[#5B9BE0]"
                      title="Buy (B)"
                    >
                      B
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenOrder(scrip.symbol, "sell", scrip.ltp);
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-bold text-white bg-[#E5342A] hover:bg-[#D42B21] dark:bg-[#EF5350]"
                      title="Sell (S)"
                    >
                      S
                    </button>
                  </div>
                ) : (
                  /* Right: LTP & % Change (Tabular Numbers) */
                  <div className="flex items-center gap-3 text-[11px] tabular-nums font-mono">
                    <span className="font-medium text-foreground">
                      {scrip.ltp.toFixed(2)}
                    </span>
                    <span className={`w-14 text-right font-semibold ${isPositive ? "text-[#1DA57A] dark:text-[#7C9A3C]" : "text-[#E5342A] dark:text-[#EF5350]"}`}>
                      {isPositive ? "+" : ""}{scrip.changePercent.toFixed(2)}%
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
