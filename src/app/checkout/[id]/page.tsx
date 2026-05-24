// src/app/checkout/[id]/page.tsx
import { notFound } from "next/navigation";
import { CheckoutClient } from "./CheckoutClient";
import type { ReservationDTO } from "@/types";

async function getReservation(id: string): Promise<ReservationDTO | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/api/reservations/${id}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function CheckoutPage({
  params,
}: {
  params: { id: string };
}) {
  const reservation = await getReservation(params.id);
  if (!reservation) notFound();

  return <CheckoutClient initialReservation={reservation} />;
}
