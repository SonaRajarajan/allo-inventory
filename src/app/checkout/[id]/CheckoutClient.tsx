"use client";
// src/app/checkout/[id]/CheckoutClient.tsx
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Countdown } from "@/components/ui/Countdown";
import { ToastContainer, toast } from "@/components/ui/Toast";
import type { ReservationDTO } from "@/types";

interface Props {
  initialReservation: ReservationDTO;
}

type Phase = "checkout" | "confirming" | "confirmed" | "released" | "expired";

export function CheckoutClient({ initialReservation }: Props) {
  const router = useRouter();
  const [reservation, setReservation] = useState<ReservationDTO>(initialReservation);
  const [phase, setPhase] = useState<Phase>(
    initialReservation.status === "CONFIRMED"
      ? "confirmed"
      : initialReservation.status === "RELEASED"
      ? "released"
      : new Date(initialReservation.expiresAt) < new Date()
      ? "expired"
      : "checkout"
  );
  const [loading, setLoading] = useState<"confirm" | "cancel" | null>(null);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; emoji: string }>>([]);

  function spawnParticles(emojis: string[]) {
    const newParticles = Array.from({ length: 12 }, (_, i) => ({
      id: Date.now() + i,
      x: 30 + Math.random() * 40,
      y: 20 + Math.random() * 60,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setParticles(newParticles);
    setTimeout(() => setParticles([]), 2000);
  }

  const handleExpire = useCallback(async () => {
    if (phase !== "checkout") return;
    setPhase("expired");
    toast.error("RESERVATION EXPIRED — STOCK RELEASED");

    // Trigger server-side release via lazy cleanup
    try {
      await fetch(`/api/reservations/${reservation.id}/release`, {
        method: "POST",
      });
    } catch {
      // Cron will clean up
    }
  }, [phase, reservation.id]);

  async function handleConfirm() {
    setLoading("confirm");
    try {
      const res = await fetch(`/api/reservations/${reservation.id}/confirm`, {
        method: "POST",
        headers: {
          "Idempotency-Key": `confirm-${reservation.id}`,
        },
      });
      const data = await res.json();

      if (res.status === 410) {
        toast.error("410 EXPIRED — Reservation has expired.");
        setPhase("expired");
        return;
      }
      if (!res.ok) {
        toast.error(`${res.status}: ${data.error}`);
        return;
      }

      setReservation((r) => ({ ...r, status: "CONFIRMED", confirmedAt: data.confirmedAt }));
      setPhase("confirmed");
      spawnParticles(["✓", "⭐", "💎", "⚔", "🏆"]);
      toast.success("PURCHASE CONFIRMED! GLORY ACHIEVED.");
    } catch {
      toast.error("NETWORK ERROR");
    } finally {
      setLoading(null);
    }
  }

  async function handleCancel() {
    setLoading("cancel");
    try {
      const res = await fetch(`/api/reservations/${reservation.id}/release`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(`${res.status}: ${data.error}`);
        return;
      }

      setReservation((r) => ({ ...r, status: "RELEASED" }));
      setPhase("released");
      toast.info("RESERVATION CANCELLED — STOCK RETURNED TO POOL");
    } catch {
      toast.error("NETWORK ERROR");
    } finally {
      setLoading(null);
    }
  }

  const price = parseFloat(reservation.productPrice);
  const totalPrice = (price * reservation.quantity).toLocaleString("en-IN");

  return (
    <div className="min-h-screen bg-pixel-bg grid-bg relative overflow-hidden">
      {/* CRT overlay */}
      <div className="pointer-events-none fixed inset-0 z-50 scanlines" />

      {/* Ambient glows */}
      <div
        className={`pointer-events-none fixed top-0 left-0 right-0 bottom-0 transition-all duration-1000 ${
          phase === "confirmed"
            ? "bg-emerald-950/20"
            : phase === "released" || phase === "expired"
            ? "bg-red-950/10"
            : "bg-purple-950/10"
        }`}
      />

      {/* Celebration particles */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="fixed pointer-events-none z-50 text-2xl"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            animation: "float 2s ease-out forwards",
          }}
        >
          {p.emoji}
        </div>
      ))}

      <ToastContainer />

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 border-b border-pixel-border bg-pixel-bg/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => router.push("/")}
            className="pixel-btn pixel-btn-ghost pixel-corners-sm text-pixel-xs"
          >
            ← BACK TO SHOP
          </button>
          <div className="flex-1" />
          <div className="font-pixel text-pixel-xs text-pixel-muted">
            RESERVATION #{reservation.id.slice(-8).toUpperCase()}
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        {/* ── Status banner ─────────────────────────────────────────────── */}
        {phase === "confirmed" && (
          <div className="pixel-corners border border-pixel-green/40 bg-emerald-950/30 p-6 text-center space-y-3 fade-in">
            <div className="font-pixel text-pixel-lg text-pixel-green glow-green animate-bounce">
              ✓ PURCHASE CONFIRMED
            </div>
            <div className="font-pixel text-pixel-xs text-pixel-muted">
              YOUR ITEM HAS BEEN SECURED. STOCK PERMANENTLY DECREMENTED.
            </div>
            <div className="font-pixel text-pixel-xs text-pixel-muted/60">
              Confirmed at: {reservation.confirmedAt ? new Date(reservation.confirmedAt).toLocaleString() : "—"}
            </div>
            <button
              onClick={() => router.push("/")}
              className="pixel-btn pixel-btn-primary pixel-corners-sm mt-4"
            >
              ← CONTINUE SHOPPING
            </button>
          </div>
        )}

        {(phase === "released") && (
          <div className="pixel-corners border border-pixel-border/40 bg-pixel-surface/30 p-6 text-center space-y-3 fade-in">
            <div className="font-pixel text-pixel-md text-pixel-muted">RESERVATION CANCELLED</div>
            <div className="font-pixel text-pixel-xs text-pixel-muted/60">
              UNITS RETURNED TO AVAILABLE STOCK
            </div>
            <button
              onClick={() => router.push("/")}
              className="pixel-btn pixel-btn-ghost pixel-corners-sm mt-4"
            >
              ← BACK TO SHOP
            </button>
          </div>
        )}

        {phase === "expired" && (
          <div className="pixel-corners border border-pixel-red/40 bg-red-950/20 p-6 text-center space-y-3 fade-in shake">
            <div className="font-pixel text-pixel-md text-pixel-red glow-red animate-pulse">
              ✗ RESERVATION EXPIRED
            </div>
            <div className="font-pixel text-pixel-xs text-pixel-muted">
              410 GONE — YOUR HOLD HAS BEEN RELEASED. STOCK RETURNED.
            </div>
            <button
              onClick={() => router.push("/")}
              className="pixel-btn pixel-btn-danger pixel-corners-sm mt-4"
            >
              ← TRY AGAIN
            </button>
          </div>
        )}

        {/* ── Main checkout card ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {/* Product panel */}
          <div className="md:col-span-3 pixel-card pixel-corners space-y-0 overflow-hidden">
            {/* Product image */}
            <div className="relative h-64 bg-pixel-surface">
              {reservation.productImage ? (
                <Image
                  src={reservation.productImage}
                  alt={reservation.productName}
                  fill
                  className="object-cover"
                  sizes="600px"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <span className="font-pixel text-pixel-xs text-pixel-muted">NO IMAGE</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-pixel-card/90 to-transparent" />

              {/* Status badge on image */}
              <div className={`absolute top-4 right-4 font-pixel text-pixel-xs px-3 py-1 pixel-corners-sm ${
                phase === "confirmed" ? "status-confirmed" :
                phase === "released" || phase === "expired" ? "status-released" :
                "status-pending"
              }`}>
                {phase === "confirmed" ? "✓ CONFIRMED" :
                 phase === "released" ? "RELEASED" :
                 phase === "expired" ? "✗ EXPIRED" :
                 "● PENDING"}
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="font-pixel text-pixel-xs text-pixel-muted mb-1">
                  #{reservation.productSku}
                </div>
                <h2 className="font-display font-bold text-2xl text-white">
                  {reservation.productName}
                </h2>
              </div>

              {/* Order details table */}
              <div className="border border-pixel-border pixel-corners-sm overflow-hidden">
                {[
                  ["WAREHOUSE", reservation.warehouseName],
                  ["QUANTITY", `${reservation.quantity} UNIT${reservation.quantity > 1 ? "S" : ""}`],
                  ["UNIT PRICE", `₹${price.toLocaleString("en-IN")}`],
                  ["RESERVED AT", new Date(reservation.createdAt).toLocaleString()],
                  ["EXPIRES AT", new Date(reservation.expiresAt).toLocaleString()],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between px-4 py-3 border-b border-pixel-border/50 last:border-0 hover:bg-pixel-surface/50 transition-colors"
                  >
                    <span className="font-pixel text-pixel-xs text-pixel-muted">{label}</span>
                    <span className="font-body text-sm text-pixel-text">{value}</span>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="flex items-center justify-between px-4 py-4 pixel-corners-sm bg-pixel-surface border border-pixel-border">
                <span className="font-pixel text-pixel-sm text-pixel-muted">TOTAL</span>
                <span className="font-pixel text-pixel-md text-pixel-gold glow-gold">
                  ₹{totalPrice}
                </span>
              </div>
            </div>
          </div>

          {/* Action panel */}
          <div className="md:col-span-2 space-y-4">
            {/* Timer */}
            {(phase === "checkout") && (
              <div className="pixel-card pixel-corners p-5 border-glow">
                <div className="font-pixel text-pixel-xs text-pixel-muted mb-4">
                  RESERVATION TIMER
                </div>
                <Countdown
                  expiresAt={reservation.expiresAt}
                  onExpire={handleExpire}
                />
              </div>
            )}

            {/* Reservation ID */}
            <div className="pixel-card pixel-corners p-5 space-y-3">
              <div className="font-pixel text-pixel-xs text-pixel-muted">RESERVATION ID</div>
              <div className="font-body text-xs text-pixel-cyan glow-cyan break-all leading-relaxed">
                {reservation.id}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(reservation.id);
                  toast.info("ID COPIED TO CLIPBOARD");
                }}
                className="font-pixel text-pixel-xs text-pixel-muted hover:text-pixel-text transition-colors"
              >
                ⎘ COPY
              </button>
            </div>

            {/* How it works */}
            <div className="pixel-card pixel-corners p-5 space-y-3">
              <div className="font-pixel text-pixel-xs text-pixel-muted">HOW IT WORKS</div>
              <div className="space-y-2">
                {[
                  { icon: "🔒", text: "Units locked via SELECT FOR UPDATE + Redis mutex" },
                  { icon: "⏱", text: "10-min hold — expired reservations auto-released" },
                  { icon: "✓", text: "Confirm → stock permanently decremented" },
                  { icon: "🔁", text: "Cancel → units return to pool instantly" },
                ].map((item) => (
                  <div key={item.text} className="flex items-start gap-2">
                    <span className="flex-shrink-0">{item.icon}</span>
                    <span className="font-body text-xs text-pixel-muted leading-relaxed">
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            {phase === "checkout" && (
              <div className="space-y-3">
                <button
                  onClick={handleConfirm}
                  disabled={loading !== null}
                  className={`pixel-btn pixel-btn-gold w-full pixel-corners-sm ${
                    loading === "confirm" ? "opacity-70 cursor-not-allowed" : ""
                  }`}
                >
                  {loading === "confirm" ? (
                    <span className="animate-pulse">PROCESSING...</span>
                  ) : (
                    <>
                      <span>💎</span> CONFIRM PURCHASE
                    </>
                  )}
                </button>

                <button
                  onClick={handleCancel}
                  disabled={loading !== null}
                  className={`pixel-btn pixel-btn-danger w-full pixel-corners-sm ${
                    loading === "cancel" ? "opacity-70 cursor-not-allowed" : ""
                  }`}
                >
                  {loading === "cancel" ? (
                    <span className="animate-pulse">CANCELLING...</span>
                  ) : (
                    <>
                      <span>✗</span> CANCEL RESERVATION
                    </>
                  )}
                </button>

                <p className="font-pixel text-pixel-xs text-pixel-muted/50 text-center leading-relaxed">
                  CONFIRMING IS FINAL. NO REFUNDS IN THIS REALM.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ── Technical details (collapsible) ───────────────────────────── */}
        <details className="pixel-card pixel-corners group">
          <summary className="p-4 cursor-pointer font-pixel text-pixel-xs text-pixel-muted hover:text-pixel-text transition-colors list-none flex items-center justify-between">
            <span>▶ TECHNICAL DETAILS (CONCURRENCY MODEL)</span>
            <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
          </summary>
          <div className="px-6 pb-6 space-y-3 border-t border-pixel-border/50 pt-4">
            <div className="font-pixel text-pixel-xs text-pixel-muted leading-relaxed space-y-2">
              <p>
                <span className="text-pixel-cyan">LAYER 1 — REDIS MUTEX:</span>{" "}
                <span className="text-pixel-muted/70">
                  acquireLock() sets a NX key with 5s TTL. Only one goroutine-equivalent
                  can hold the lock per (product, warehouse) pair.
                </span>
              </p>
              <p>
                <span className="text-pixel-cyan">LAYER 2 — SELECT FOR UPDATE:</span>{" "}
                <span className="text-pixel-muted/70">
                  Inside a Prisma transaction, we issue a raw SQL SELECT ... FOR UPDATE
                  on StockLevel. This row-level lock prevents phantom reads at the DB layer.
                </span>
              </p>
              <p>
                <span className="text-pixel-cyan">IDEMPOTENCY:</span>{" "}
                <span className="text-pixel-muted/70">
                  Pass Idempotency-Key header. Response is cached in Redis for 24h.
                  Retries return the original response without double-booking.
                </span>
              </p>
              <p>
                <span className="text-pixel-cyan">EXPIRY:</span>{" "}
                <span className="text-pixel-muted/70">
                  Vercel Cron at /api/cron/cleanup runs every minute. Lazy cleanup
                  also fires on GET /api/products and GET /api/reservations/:id.
                </span>
              </p>
            </div>
          </div>
        </details>
      </main>
    </div>
  );
}
