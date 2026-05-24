/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        pixel: ["var(--font-pixel)", "monospace"],
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      colors: {
        pixel: {
          bg: "#0a0a0f",
          surface: "#12121a",
          card: "#1a1a28",
          border: "#2a2a45",
          accent: "#7c3aed",
          gold: "#f59e0b",
          green: "#10b981",
          red: "#ef4444",
          blue: "#3b82f6",
          cyan: "#06b6d4",
          text: "#e2e8f0",
          muted: "#64748b",
        },
      },
      animation: {
        "pixel-pulse": "pixelPulse 2s ease-in-out infinite",
        "scanline": "scanline 8s linear infinite",
        "float": "float 3s ease-in-out infinite",
        "glitch": "glitch 0.3s ease-in-out",
        "shimmer": "shimmer 2s linear infinite",
        "countdown-pulse": "countdownPulse 1s ease-in-out infinite",
        "pixel-border": "pixelBorder 3s linear infinite",
      },
      keyframes: {
        pixelPulse: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.7", transform: "scale(0.98)" },
        },
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        glitch: {
          "0%": { transform: "translateX(0)" },
          "20%": { transform: "translateX(-3px)" },
          "40%": { transform: "translateX(3px)" },
          "60%": { transform: "translateX(-2px)" },
          "80%": { transform: "translateX(2px)" },
          "100%": { transform: "translateX(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        countdownPulse: {
          "0%, 100%": { color: "#ef4444", textShadow: "0 0 10px #ef4444" },
          "50%": { color: "#fca5a5", textShadow: "0 0 20px #ef4444" },
        },
        pixelBorder: {
          "0%": { backgroundPosition: "0% 0%" },
          "100%": { backgroundPosition: "200% 200%" },
        },
      },
      backgroundImage: {
        "pixel-grid":
          "linear-gradient(rgba(124,58,237,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.05) 1px, transparent 1px)",
        "crt-overlay":
          "repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0px, rgba(0,0,0,0.03) 1px, transparent 1px, transparent 2px)",
      },
      backgroundSize: {
        "pixel-grid": "32px 32px",
      },
      boxShadow: {
        "pixel-glow": "0 0 20px rgba(124,58,237,0.4), 0 0 40px rgba(124,58,237,0.2)",
        "gold-glow": "0 0 20px rgba(245,158,11,0.4), 0 0 40px rgba(245,158,11,0.2)",
        "green-glow": "0 0 20px rgba(16,185,129,0.4)",
        "red-glow": "0 0 20px rgba(239,68,68,0.4)",
        "pixel-card": "0 4px 0 rgba(124,58,237,0.3), 0 8px 0 rgba(124,58,237,0.15), inset 0 1px 0 rgba(255,255,255,0.05)",
      },
    },
  },
  plugins: [],
};
