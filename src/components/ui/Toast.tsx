"use client";
// src/components/ui/Toast.tsx
import { useEffect, useState } from "react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastData {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

const icons: Record<ToastType, string> = {
  success: "✓",
  error: "✗",
  warning: "⚠",
  info: "ℹ",
};

const colors: Record<ToastType, string> = {
  success: "border-pixel-green text-pixel-green bg-emerald-950/80",
  error: "border-pixel-red text-pixel-red bg-red-950/80",
  warning: "border-pixel-gold text-pixel-gold bg-amber-950/80",
  info: "border-pixel-cyan text-pixel-cyan bg-cyan-950/80",
};

function ToastItem({
  toast,
  onRemove,
}: {
  toast: ToastData;
  onRemove: (id: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 10);
    const hideTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onRemove(toast.id), 300);
    }, toast.duration ?? 4000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [toast, onRemove]);

  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 border backdrop-blur-md
        pixel-corners-sm font-pixel text-pixel-xs max-w-sm
        transition-all duration-300
        ${colors[toast.type]}
        ${visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}
      `}
    >
      <span className="text-base flex-shrink-0">{icons[toast.type]}</span>
      <span className="leading-relaxed">{toast.message}</span>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(() => onRemove(toast.id), 300);
        }}
        className="ml-auto opacity-50 hover:opacity-100 transition-opacity flex-shrink-0"
      >
        ✕
      </button>
    </div>
  );
}

// Global toast state
type ToastListener = (toasts: ToastData[]) => void;
let toasts: ToastData[] = [];
const listeners: Set<ToastListener> = new Set();

function notify() {
  listeners.forEach((l) => l([...toasts]));
}

export const toast = {
  show(message: string, type: ToastType = "info", duration = 4000) {
    const id = Math.random().toString(36).slice(2);
    toasts = [...toasts, { id, message, type, duration }];
    notify();
  },
  success(message: string) {
    this.show(message, "success");
  },
  error(message: string) {
    this.show(message, "error", 6000);
  },
  warning(message: string) {
    this.show(message, "warning");
  },
  info(message: string) {
    this.show(message, "info");
  },
};

export function ToastContainer() {
  const [items, setItems] = useState<ToastData[]>([]);

  useEffect(() => {
    const listener: ToastListener = (t) => setItems(t);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  function removeToast(id: string) {
    toasts = toasts.filter((t) => t.id !== id);
    notify();
  }

  return (
    <div className="toast-container">
      {items.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={removeToast} />
      ))}
    </div>
  );
}
