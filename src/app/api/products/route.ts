// src/app/api/products/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { releaseExpiredReservations } from "@/lib/expiry";
import type { ProductDTO } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Lazy cleanup on every product fetch
    await releaseExpiredReservations();

    const products = await prisma.product.findMany({
      include: {
        stockLevels: {
          include: { warehouse: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const dto: ProductDTO[] = products.map((p) => {
      const levels = p.stockLevels.map((sl) => ({
        warehouseId: sl.warehouseId,
        warehouseName: sl.warehouse.name,
        warehouseLocation: sl.warehouse.location,
        totalUnits: sl.totalUnits,
        reserved: sl.reserved,
        available: Math.max(0, sl.totalUnits - sl.reserved),
      }));

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        description: p.description,
        imageUrl: p.imageUrl,
        price: p.price.toString(),
        stockLevels: levels,
        totalAvailable: levels.reduce((sum, l) => sum + l.available, 0),
      };
    });

    return NextResponse.json(dto);
  } catch (err) {
    console.error("[GET /api/products]", err);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
