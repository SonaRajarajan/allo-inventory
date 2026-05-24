// src/components/ui/StockBadge.tsx
interface StockBadgeProps {
  available: number;
  total: number;
}

export function StockBadge({ available, total }: StockBadgeProps) {
  const percent = total === 0 ? 0 : (available / total) * 100;
  const isCritical = available <= 2;
  const isLow = available <= 5;
  const outOfStock = available === 0;

  if (outOfStock) {
    return (
      <span className="font-pixel text-pixel-xs px-2 py-1 pixel-corners-sm bg-red-950/50 border border-pixel-red/30 text-pixel-red">
        OUT OF STOCK
      </span>
    );
  }

  if (isCritical) {
    return (
      <span className="font-pixel text-pixel-xs px-2 py-1 pixel-corners-sm bg-red-950/50 border border-pixel-red/40 text-pixel-red animate-pulse">
        LAST {available}!
      </span>
    );
  }

  if (isLow) {
    return (
      <span className="font-pixel text-pixel-xs px-2 py-1 pixel-corners-sm bg-amber-950/50 border border-pixel-gold/40 text-pixel-gold">
        LOW: {available}
      </span>
    );
  }

  return (
    <span className="font-pixel text-pixel-xs px-2 py-1 pixel-corners-sm bg-emerald-950/50 border border-pixel-green/30 text-pixel-green">
      {available} AVAIL
    </span>
  );
}
