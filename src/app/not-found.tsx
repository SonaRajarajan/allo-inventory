// src/app/not-found.tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-pixel-bg grid-bg flex items-center justify-center">
      <div className="text-center space-y-8 px-6">
        <div className="font-pixel text-6xl text-pixel-accent glow-purple animate-pulse">
          404
        </div>
        <div className="space-y-2">
          <div className="font-pixel text-pixel-md text-pixel-text">ITEM NOT FOUND</div>
          <div className="font-pixel text-pixel-xs text-pixel-muted">
            THE ITEM YOU SEEK DOES NOT EXIST IN THIS REALM
          </div>
        </div>
        <Link
          href="/"
          className="pixel-btn pixel-btn-primary pixel-corners-sm inline-flex"
        >
          ← RETURN TO SHOP
        </Link>
      </div>
    </div>
  );
}
