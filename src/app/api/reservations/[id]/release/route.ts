// src/app/api/reservations/[id]/release/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: params.id },
      });

      if (!reservation) {
        return { ok: false, statusCode: 404, error: "Reservation not found." };
      }

      if (reservation.status !== "PENDING") {
        return {
          ok: false,
          statusCode: 409,
          error: `Cannot release a reservation with status: ${reservation.status}.`,
        };
      }

      const released = await tx.reservation.update({
        where: { id: params.id },
        data: { status: "RELEASED", releasedAt: new Date() },
      });

      await tx.stockLevel.update({
        where: {
          productId_warehouseId: {
            productId: reservation.productId,
            warehouseId: reservation.warehouseId,
          },
        },
        data: { reserved: { decrement: reservation.quantity } },
      });

      return { ok: true, released };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }

    return NextResponse.json({
      id: result.released!.id,
      status: result.released!.status,
      releasedAt: result.released!.releasedAt?.toISOString(),
    });
  } catch (err) {
    console.error("[POST /api/reservations/:id/release]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
