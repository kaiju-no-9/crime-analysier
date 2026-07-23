import React, { useState } from "react";
import { X, ChevronDown, ChevronUp, DollarSign, ShieldAlert, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface OrderWindowProps {
  isOpen: boolean;
  onClose: () => void;
  symbol: string;
  type: "buy" | "sell";
  price?: number;
}

export const OrderWindow: React.FC<OrderWindowProps> = ({
  isOpen,
  onClose,
  symbol,
  type,
  price = 1245.50
}) => {
  const [orderType, setOrderType] = useState<"market" | "limit">("limit");
  const [productType, setProductType] = useState<"cnc" | "mis" | "nrml">("mis");
  const [quantity, setQuantity] = useState<number>(100);
  const [customPrice, setCustomPrice] = useState<number>(price);
  const [showMore, setShowMore] = useState(false);
  const [validity, setValidity] = useState<"day" | "ioc">("day");

  // Dragging state
  const [position, setPosition] = useState({ x: 340, y: 120 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  if (!isOpen) return null;

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: Math.max(10, Math.min(window.innerWidth - 380, e.clientX - dragOffset.x)),
      y: Math.max(10, Math.min(window.innerHeight - 450, e.clientY - dragOffset.y))
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const isBuy = type === "buy";
  const headerBg = isBuy ? "bg-[#387ED1] dark:bg-[#5B9BE0]" : "bg-[#E5342A] dark:bg-[#EF5350]";
  const marginRequired = (quantity * (orderType === "market" ? price : customPrice) * (productType === "mis" ? 0.2 : 1.0)).toFixed(2);

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
      className="fixed z-50 w-[360px] bg-card border border-border rounded shadow-2xl overflow-hidden font-sans text-xs select-none animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Draggable Header */}
      <div
        onMouseDown={handleMouseDown}
        className={`${headerBg} text-white px-4 py-2.5 flex items-center justify-between cursor-move active:cursor-grabbing font-medium tracking-tight`}
      >
        <div className="flex items-center gap-2">
          <span className="font-bold uppercase tracking-wider text-[11px] px-1.5 py-0.5 rounded bg-black/20">
            {type.toUpperCase()}
          </span>
          <span className="font-bold text-sm">{symbol || "RELIANCE"}</span>
          <span className="text-[10px] opacity-80 uppercase font-mono">NSE</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-black/20 rounded transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-4">
        {/* Product Type Segmented Control (CNC / MIS / NRML) */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
            Product
          </label>
          <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded border border-border text-center">
            {[
              { id: "mis", label: "Intraday (MIS)", desc: "Leveraged" },
              { id: "cnc", label: "Longterm (CNC)", desc: "Delivery" },
              { id: "nrml", label: "Normal (NRML)", desc: "F&O" }
            ].map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProductType(p.id as any)}
                className={`py-1.5 px-2 rounded text-xs font-semibold transition-all ${
                  productType === p.id
                    ? "bg-background text-foreground shadow-sm border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.label.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity & Price Fields */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
              Qty
            </label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
              className="w-full h-8 bg-background border border-border rounded px-2.5 text-xs font-semibold tabular-nums focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Price
              </label>
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setOrderType("market")}
                  className={`px-1 rounded ${orderType === "market" ? "text-primary font-bold" : "text-muted-foreground"}`}
                >
                  MKT
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("limit")}
                  className={`px-1 rounded ${orderType === "limit" ? "text-primary font-bold" : "text-muted-foreground"}`}
                >
                  LMT
                </button>
              </div>
            </div>
            <input
              type="number"
              step="0.05"
              disabled={orderType === "market"}
              value={orderType === "market" ? price : customPrice}
              onChange={(e) => setCustomPrice(parseFloat(e.target.value) || 0)}
              className="w-full h-8 bg-background border border-border rounded px-2.5 text-xs font-semibold tabular-nums focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 disabled:bg-muted"
            />
          </div>
        </div>

        {/* More Options Disclosure Toggle */}
        <div className="border-t border-border pt-2">
          <button
            type="button"
            onClick={() => setShowMore(!showMore)}
            className="flex items-center justify-between w-full text-[11px] font-semibold text-muted-foreground hover:text-foreground py-1"
          >
            <span>More Options (Validity, Stop-loss)</span>
            {showMore ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showMore && (
            <div className="mt-2 space-y-3 pt-2 border-t border-border/60 animate-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-[11px]">Order Validity</span>
                <div className="flex gap-1 bg-muted p-0.5 rounded border">
                  <button
                    type="button"
                    onClick={() => setValidity("day")}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${validity === "day" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                  >
                    DAY
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidity("ioc")}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${validity === "ioc" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                  >
                    IOC
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Margin Required Footer */}
        <div className="pt-2 border-t border-border flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground font-medium">Margin required:</span>
          <span className="font-bold tabular-nums text-foreground">₹{Number(marginRequired).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button variant="outline" onClick={onClose} className="h-8 text-xs font-semibold rounded-[2px]">
            Cancel
          </Button>
          <Button
            onClick={() => {
              alert(`${isBuy ? 'BUY' : 'SELL'} Order placed for ${quantity} shares of ${symbol} at ₹${orderType === 'market' ? price : customPrice}`);
              onClose();
            }}
            className={`h-8 text-xs font-bold rounded-[2px] text-white ${
              isBuy ? "bg-[#387ED1] hover:bg-[#2D66AC] dark:bg-[#5B9BE0]" : "bg-[#E5342A] hover:bg-[#D42B21] dark:bg-[#EF5350]"
            }`}
          >
            {isBuy ? "BUY" : "SELL"}
          </Button>
        </div>
      </div>
    </div>
  );
};
