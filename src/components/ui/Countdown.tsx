"use client";
// src/components/ui/Countdown.tsx
import { useEffect, useState } from "react";

interface CountdownProps {
  expiresAt: string;
  onExpire?: () => void;
}

export function Countdown({ expiresAt, onExpire }: CountdownProps) {
  const [remaining, setRemaining] = useState<number>(0);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    function tick() {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setRemaining(0);
        setExpired(true);
        onExpire?.();
        return;
      }
      setRemaining(diff);
    }

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  const totalMs = 10 * 60 * 1000;
  const percent = Math.max(0, Math.min(100, (remaining / totalMs) * 100));
  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  const isCritical = remaining < 60_000 && !expired;
  const isWarning = remaining < 180_000 && !expired;

  if (expired) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between font-pixel text-pixel-xs">
          <span className="text-pixel-muted">TIME REMAINING</span>
          <span className="text-pixel-red glow-red animate-pulse">EXPIRED</span>
        </div>
        <div className="pixel-progress">
          <div className="pixel-progress-bar hp-critical" style={{ width: "0%" }} />
        </div>
      </div>
    );
  }

  const barColor = isCritical ? "hp-critical" : isWarning ? "hp-medium" : "hp-high";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-pixel text-pixel-xs text-pixel-muted">TIME REMAINING</span>
        <div
          className={`font-pixel text-pixel-md tabular-nums ${
            isCritical ? "text-pixel-red glow-red animate-pulse" : isWarning ? "text-pixel-gold glow-gold" : "text-pixel-green glow-green"
          }`}
        >
          {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
        </div>
      </div>

      <div className="pixel-progress">
        <div
          className={`pixel-progress-bar ${barColor}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {isCritical && (
        <p className="font-pixel text-pixel-xs text-pixel-red text-center animate-pulse">
          ⚠ HURRY! RESERVATION EXPIRING SOON
        </p>
      )}
    </div>
  );
}
