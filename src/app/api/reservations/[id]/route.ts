// src/app/api/reservations/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { releaseExpiredReservations } from "@/lib/expiry";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Lazy cleanup before responding
    await releaseExpiredReservations();

    const r = await prisma.reservation.findUnique({
      where: { id: params.id },
      include: {
        product: { select: { name: true, sku: true, imageUrl: true, price: true } },
        warehouse: { select: { name: true } },
      },
    });

    if (!r) {
      return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: r.id,
      productId: r.productId,
      productName: r.product.name,
      productSku: r.product.sku,
      productImage: r.product.imageUrl,
      productPrice: r.product.price.toString(),
      warehouseId: r.warehouseId,
      warehouseName: r.warehouse.name,
      quantity: r.quantity,
      status: r.status,
      expiresAt: r.expiresAt.toISOString(),
      confirmedAt: r.confirmedAt?.toISOString() ?? null,
      releasedAt: r.releasedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    });
  } catch (err) {
    console.error("[GET /api/reservations/:id]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
