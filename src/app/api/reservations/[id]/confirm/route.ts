// src/app/api/reservations/[id]/confirm/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getIdempotencyRecord, setIdempotencyRecord } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const idempotencyKey = req.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = await getIdempotencyRecord(`confirm:${idempotencyKey}`);
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.statusCode });
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: params.id },
      });

      if (!reservation) {
        return { ok: false, statusCode: 404, error: "Reservation not found." };
      }

      if (reservation.status === "CONFIRMED") {
        return { ok: false, statusCode: 409, error: "Reservation is already confirmed." };
      }

      if (reservation.status === "RELEASED") {
        return { ok: false, statusCode: 410, error: "Reservation has been released and cannot be confirmed." };
      }

      if (reservation.expiresAt < new Date()) {
        // Lazy release on confirm attempt
        await tx.reservation.update({
          where: { id: reservation.id },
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
        return { ok: false, statusCode: 410, error: "Reservation has expired. Your hold has been released." };
      }

      const now = new Date();
      const confirmed = await tx.reservation.update({
        where: { id: params.id },
        data: { status: "CONFIRMED", confirmedAt: now },
        include: {
          product: { select: { name: true, sku: true, imageUrl: true, price: true } },
          warehouse: { select: { name: true } },
        },
      });

      // Permanently decrement total stock and release the reserved count
      await tx.stockLevel.update({
        where: {
          productId_warehouseId: {
            productId: reservation.productId,
            warehouseId: reservation.warehouseId,
          },
        },
        data: {
          totalUnits: { decrement: reservation.quantity },
          reserved: { decrement: reservation.quantity },
        },
      });

      return { ok: true, confirmed };
    });

    if (!result.ok) {
      const errBody = { error: result.error };
      if (idempotencyKey) {
        await setIdempotencyRecord(`confirm:${idempotencyKey}`, result.statusCode!, errBody);
      }
      return NextResponse.json(errBody, { status: result.statusCode });
    }

    const c = result.confirmed!;
    const responseBody = {
      id: c.id,
      productName: c.product.name,
      warehouseName: c.warehouse.name,
      quantity: c.quantity,
      status: c.status,
      expiresAt: c.expiresAt.toISOString(),
      confirmedAt: c.confirmedAt?.toISOString() ?? null,
    };

    if (idempotencyKey) {
      await setIdempotencyRecord(`confirm:${idempotencyKey}`, 200, responseBody);
    }

    return NextResponse.json(responseBody);
  } catch (err) {
    console.error("[POST /api/reservations/:id/confirm]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
