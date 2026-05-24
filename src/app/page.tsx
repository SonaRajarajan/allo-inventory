// src/app/page.tsx
import { ProductCard } from "@/components/ProductCard";
import { ToastContainer } from "@/components/ui/Toast";
import type { ProductDTO } from "@/types";

async function getProducts(): Promise<ProductDTO[]> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/api/products`,
    { cache: "no-store" }
  );
  if (!res.ok) return [];
  return res.json();
}

export default async function HomePage() {
  const products = await getProducts();
  const totalAvailable = products.reduce((s, p) => s + p.totalAvailable, 0);

  return (
    <div className="min-h-screen bg-pixel-bg grid-bg relative overflow-hidden">
      {/* CRT scanline overlay */}
      <div className="pointer-events-none fixed inset-0 z-50 scanlines" />

      {/* Ambient glow blobs */}
      <div className="pointer-events-none fixed top-0 left-1/4 w-96 h-96 bg-purple-900/10 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed bottom-1/4 right-1/4 w-80 h-80 bg-blue-900/8 rounded-full blur-3xl" />

      <ToastContainer />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-pixel-border bg-pixel-bg/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-10 h-10 bg-pixel-accent pixel-corners-sm flex items-center justify-center float">
                <span className="font-pixel text-pixel-sm text-white">A</span>
              </div>
              <div className="absolute inset-0 bg-pixel-accent/30 blur-md rounded-full" />
            </div>
            <div>
              <div className="font-pixel text-pixel-sm text-white glow-purple tracking-widest">
                ALLO
              </div>
              <div className="font-pixel text-pixel-xs text-pixel-muted tracking-widest">
                INVENTORY NEXUS
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="hidden md:flex items-center gap-6">
            <div className="text-center">
              <div className="font-pixel text-pixel-lg text-pixel-gold glow-gold">
                {products.length}
              </div>
              <div className="font-pixel text-pixel-xs text-pixel-muted">ITEMS</div>
            </div>
            <div className="w-px h-8 bg-pixel-border" />
            <div className="text-center">
              <div className="font-pixel text-pixel-lg text-pixel-green glow-green">
                {totalAvailable}
              </div>
              <div className="font-pixel text-pixel-xs text-pixel-muted">IN STOCK</div>
            </div>
            <div className="w-px h-8 bg-pixel-border" />
            <div className="text-center">
              <div className="font-pixel text-pixel-lg text-pixel-cyan glow-cyan">3</div>
              <div className="font-pixel text-pixel-xs text-pixel-muted">WAREHOUSES</div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex items-center gap-3">
            <a
              href="/api/reservations"
              target="_blank"
              className="pixel-btn pixel-btn-ghost pixel-corners-sm hidden sm:flex"
            >
              API DOCS
            </a>
          </nav>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative max-w-7xl mx-auto px-6 pt-16 pb-12 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 border border-pixel-accent/30 pixel-corners-sm bg-purple-950/30 mb-8 fade-in">
          <span className="font-pixel text-pixel-xs text-pixel-accent">◆</span>
          <span className="font-pixel text-pixel-xs text-pixel-muted">MULTI-WAREHOUSE FULFILLMENT PLATFORM</span>
          <span className="font-pixel text-pixel-xs text-pixel-accent">◆</span>
        </div>

        <h1 className="font-display font-bold text-5xl md:text-7xl text-white mb-4 fade-in fade-in-delay-1">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-violet-300 to-purple-500">
            ITEM SHOP
          </span>
        </h1>

        <p className="font-pixel text-pixel-xs text-pixel-muted max-w-lg mx-auto leading-relaxed mb-2 fade-in fade-in-delay-2">
          SECURE YOUR ITEMS WITH A 10-MINUTE RESERVATION HOLD.
        </p>
        <p className="font-pixel text-pixel-xs text-pixel-muted/60 max-w-lg mx-auto leading-relaxed fade-in fade-in-delay-2">
          RACE-CONDITION-FREE STOCK MANAGEMENT // SELECT FOR UPDATE + REDIS LOCKING
        </p>

        {/* Pixel art decoration row */}
        <div className="flex items-center justify-center gap-6 mt-10 fade-in fade-in-delay-3">
          {["⚔", "🛡", "⚗", "👟", "🏹", "💎"].map((emoji, i) => (
            <span
              key={i}
              className="text-2xl"
              style={{
                animation: `float ${2 + i * 0.3}s ease-in-out infinite`,
                animationDelay: `${i * 0.2}s`,
              }}
            >
              {emoji}
            </span>
          ))}
        </div>
      </section>

      {/* ── Product Grid ────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 pb-20">
        {/* Filter bar */}
        <div className="flex items-center justify-between mb-8 fade-in fade-in-delay-3">
          <div className="font-pixel text-pixel-xs text-pixel-muted">
            {products.length} ITEMS FOUND
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-pixel-green animate-pulse" />
            <span className="font-pixel text-pixel-xs text-pixel-muted">LIVE STOCK</span>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-32 space-y-4">
            <div className="font-pixel text-pixel-lg text-pixel-muted">¯\_(ツ)_/¯</div>
            <div className="font-pixel text-pixel-xs text-pixel-muted">NO ITEMS FOUND</div>
            <div className="font-pixel text-pixel-xs text-pixel-muted/60">
              RUN: npm run db:seed
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-pixel-border py-8 text-center">
        <div className="font-pixel text-pixel-xs text-pixel-muted/40 tracking-widest">
          ALLO ENGINEERING EXERCISE // BUILT WITH NEXT.JS + PRISMA + REDIS
        </div>
        <div className="font-pixel text-pixel-xs text-pixel-muted/20 mt-2">
          © {new Date().getFullYear()} // INSERT COIN TO CONTINUE
        </div>
      </footer>
    </div>
  );
}
