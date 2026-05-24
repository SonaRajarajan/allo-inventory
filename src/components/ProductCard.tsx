"use client";
// src/components/ProductCard.tsx
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { StockBadge } from "./ui/StockBadge";
import { toast } from "./ui/Toast";
import type { ProductDTO } from "@/types";

interface ProductCardProps {
  product: ProductDTO;
  index: number;
}

export function ProductCard({ product, index }: ProductCardProps) {
  const router = useRouter();
  const [selectedWarehouse, setSelectedWarehouse] = useState(
    product.stockLevels.find((s) => s.available > 0)?.warehouseId ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [glitch, setGlitch] = useState(false);

  const selected = product.stockLevels.find((s) => s.warehouseId === selectedWarehouse);
  const maxQty = selected?.available ?? 0;
  const canReserve = maxQty > 0 && selectedWarehouse;

  async function handleReserve() {
    if (!canReserve) return;
    setLoading(true);
    setGlitch(true);
    setTimeout(() => setGlitch(false), 400);

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `${product.id}-${selectedWarehouse}-${Date.now()}`,
        },
        body: JSON.stringify({
          productId: product.id,
          warehouseId: selectedWarehouse,
          quantity,
        }),
      });

      const data = await res.json();

      if (res.status === 409) {
        toast.error(`✗ NOT ENOUGH STOCK — ${data.error}`);
        return;
      }
      if (!res.ok) {
        toast.error(`ERROR ${res.status}: ${data.error}`);
        return;
      }

      toast.success(`RESERVED: ${quantity}x ${product.name}`);
      router.push(`/checkout/${data.id}`);
    } catch {
      toast.error("NETWORK ERROR — CHECK CONNECTION");
    } finally {
      setLoading(false);
    }
  }

  const rarityColor =
    product.totalAvailable === 0
      ? "text-pixel-red"
      : product.totalAvailable <= 3
      ? "text-pixel-red"
      : product.totalAvailable <= 10
      ? "text-pixel-gold"
      : "text-pixel-green";

  const rarity =
    product.totalAvailable === 0
      ? "DEPLETED"
      : product.totalAvailable <= 3
      ? "LEGENDARY"
      : product.totalAvailable <= 10
      ? "RARE"
      : product.totalAvailable <= 30
      ? "UNCOMMON"
      : "COMMON";

  return (
    <div
      className={`pixel-card pixel-corners group cursor-pointer fade-in fade-in-delay-${Math.min(index + 1, 4)}`}
      style={{ animationDelay: `${index * 0.08}s` }}
    >
      {/* Rarity banner */}
      <div
        className={`absolute top-0 left-0 right-0 h-0.5 ${
          rarity === "LEGENDARY"
            ? "bg-gradient-to-r from-transparent via-yellow-400 to-transparent"
            : rarity === "RARE"
            ? "bg-gradient-to-r from-transparent via-purple-400 to-transparent"
            : rarity === "DEPLETED"
            ? "bg-gradient-to-r from-transparent via-red-600 to-transparent"
            : "bg-gradient-to-r from-transparent via-pixel-border to-transparent"
        }`}
      />

      {/* Product image */}
      <div className="relative h-48 overflow-hidden bg-pixel-surface">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            className="object-cover transition-all duration-500 group-hover:scale-110 group-hover:brightness-110"
            sizes="(max-width: 768px) 100vw, 400px"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <span className="font-pixel text-pixel-xs text-pixel-muted">NO IMAGE</span>
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-pixel-card via-transparent to-transparent" />

        {/* Rarity badge */}
        <div className={`absolute top-3 right-3 font-pixel text-pixel-xs px-2 py-1 pixel-corners-sm ${
          rarity === "LEGENDARY" ? "bg-amber-950/90 border border-pixel-gold/60 text-pixel-gold glow-gold" :
          rarity === "RARE" ? "bg-purple-950/90 border border-purple-400/60 text-purple-300" :
          rarity === "DEPLETED" ? "bg-red-950/90 border border-pixel-red/60 text-pixel-red" :
          "bg-pixel-surface/90 border border-pixel-border text-pixel-muted"
        }`}>
          ◆ {rarity}
        </div>

        {/* SKU */}
        <div className="absolute bottom-3 left-3 font-pixel text-pixel-xs text-pixel-muted/80">
          #{product.sku}
        </div>
      </div>

      {/* Card body */}
      <div className="p-5 space-y-4">
        {/* Name + price */}
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-display font-bold text-lg text-pixel-text leading-tight group-hover:text-purple-300 transition-colors ${glitch ? "animate-glitch" : ""}`}>
            {product.name}
          </h3>
          <div className="font-pixel text-pixel-sm text-pixel-gold glow-gold whitespace-nowrap">
            ₹{parseFloat(product.price).toLocaleString("en-IN")}
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <p className="font-body text-xs text-pixel-muted leading-relaxed line-clamp-2">
            {product.description}
          </p>
        )}

        {/* Stock bars */}
        <div className="space-y-2">
          <div className="font-pixel text-pixel-xs text-pixel-muted mb-1">STOCK PER WAREHOUSE</div>
          {product.stockLevels.map((sl) => {
            const pct = sl.totalUnits === 0 ? 0 : (sl.available / sl.totalUnits) * 100;
            return (
              <div key={sl.warehouseId} className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-body text-xs text-pixel-muted truncate">{sl.warehouseName}</span>
                  <StockBadge available={sl.available} total={sl.totalUnits} />
                </div>
                <div className="pixel-progress">
                  <div
                    className={`pixel-progress-bar ${
                      pct > 50 ? "hp-high" : pct > 20 ? "hp-medium" : "hp-low"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Controls */}
        {product.totalAvailable > 0 && (
          <div className="space-y-3 pt-2 border-t border-pixel-border">
            {/* Warehouse selector */}
            <div className="space-y-1">
              <label className="font-pixel text-pixel-xs text-pixel-muted">WAREHOUSE</label>
              <select
                value={selectedWarehouse}
                onChange={(e) => {
                  setSelectedWarehouse(e.target.value);
                  setQuantity(1);
                }}
                className="w-full bg-pixel-surface border border-pixel-border text-pixel-text font-body text-xs px-3 py-2 focus:outline-none focus:border-pixel-accent pixel-corners-sm appearance-none"
              >
                {product.stockLevels
                  .filter((s) => s.available > 0)
                  .map((s) => (
                    <option key={s.warehouseId} value={s.warehouseId}>
                      {s.warehouseName} — {s.available} avail
                    </option>
                  ))}
              </select>
            </div>

            {/* Quantity */}
            <div className="flex items-center gap-3">
              <span className="font-pixel text-pixel-xs text-pixel-muted">QTY</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 bg-pixel-surface border border-pixel-border text-pixel-text font-pixel text-pixel-sm hover:border-pixel-accent hover:text-purple-300 transition-all pixel-corners-sm"
                >
                  −
                </button>
                <span className="w-10 text-center font-pixel text-pixel-sm text-pixel-gold">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="w-8 h-8 bg-pixel-surface border border-pixel-border text-pixel-text font-pixel text-pixel-sm hover:border-pixel-accent hover:text-purple-300 transition-all pixel-corners-sm"
                >
                  +
                </button>
              </div>
              <span className="font-body text-xs text-pixel-muted ml-auto">
                MAX {maxQty}
              </span>
            </div>

            {/* Reserve button */}
            <button
              onClick={handleReserve}
              disabled={!canReserve || loading}
              className={`pixel-btn pixel-btn-primary w-full pixel-corners-sm ${
                loading ? "opacity-70 cursor-not-allowed" : ""
              }`}
            >
              {loading ? (
                <span className="animate-pulse">RESERVING...</span>
              ) : (
                <>
                  <span>⚔</span> RESERVE NOW
                </>
              )}
            </button>
          </div>
        )}

        {product.totalAvailable === 0 && (
          <button
            disabled
            className="pixel-btn w-full pixel-corners-sm bg-pixel-surface border border-pixel-border/30 text-pixel-muted cursor-not-allowed font-pixel text-pixel-xs"
          >
            ✗ OUT OF STOCK
          </button>
        )}
      </div>
    </div>
  );
}
