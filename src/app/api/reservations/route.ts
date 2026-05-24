// src/app/api/reservations/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { acquireLock, releaseLock, getIdempotencyRecord, setIdempotencyRecord } from "@/lib/redis";
import { ReserveSchema } from "@/types";

export const dynamic = "force-dynamic";

const RESERVATION_TTL_MINUTES = 10;

export async function POST(req: NextRequest) {
  // ── Idempotency ────────────────────────────────────────────────────────────
  const idempotencyKey = req.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = await getIdempotencyRecord(idempotencyKey);
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.statusCode });
    }
  }

  // ── Parse & validate body ──────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ReserveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }
  const { productId, warehouseId, quantity } = parsed.data;

  // ── Distributed lock — one per (product, warehouse) ───────────────────────
  // This prevents the race condition where two concurrent requests each read
  // "available = 1", both succeed, and double-book the last unit.
  const lockKey = `stock:${productId}:${warehouseId}`;
  const lockToken = await acquireLock(lockKey);
  if (!lockToken) {
    return NextResponse.json(
      { error: "Another reservation is in progress. Please retry." },
      { status: 503 }
    );
  }

  try {
    // ── Transactional reserve ──────────────────────────────────────────────
    // We use a Postgres transaction with a SELECT FOR UPDATE (via $queryRaw)
    // as a second layer of defense even without Redis.
    const result = await prisma.$transaction(async (tx) => {
      // Lock the row at the DB level too (belt-and-suspenders)
      const rows = await tx.$queryRaw<
        { id: string; total_units: number; reserved: number }[]
      >`
        SELECT id, "totalUnits" as total_units, reserved
        FROM "StockLevel"
        WHERE "productId" = ${productId}
          AND "warehouseId" = ${warehouseId}
        FOR UPDATE
      `;

      if (rows.length === 0) {
        return { ok: false, statusCode: 404, error: "Stock record not found for this product/warehouse combination." };
      }

      const stock = rows[0];
      const available = stock.total_units - stock.reserved;

      if (available < quantity) {
        return {
          ok: false,
          statusCode: 409,
          error: `Not enough stock. Requested: ${quantity}, Available: ${available}.`,
        };
      }

      // Increment reserved count
      await tx.stockLevel.update({
        where: { id: stock.id },
        data: { reserved: { increment: quantity } },
      });

      const expiresAt = new Date(
        Date.now() + RESERVATION_TTL_MINUTES * 60 * 1_000
      );

      const reservation = await tx.reservation.create({
        data: { productId, warehouseId, quantity, status: "PENDING", expiresAt },
        include: {
          product: { select: { name: true, sku: true, imageUrl: true, price: true } },
          warehouse: { select: { name: true } },
        },
      });

      return { ok: true, reservation };
    });

    if (!result.ok) {
      const errBody = { error: result.error };
      if (idempotencyKey) {
        await setIdempotencyRecord(idempotencyKey, result.statusCode!, errBody);
      }
      return NextResponse.json(errBody, { status: result.statusCode });
    }

    const r = result.reservation!;
    const responseBody = {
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
      confirmedAt: null,
      releasedAt: null,
      createdAt: r.createdAt.toISOString(),
    };

    if (idempotencyKey) {
      await setIdempotencyRecord(idempotencyKey, 201, responseBody);
    }

    return NextResponse.json(responseBody, { status: 201 });
  } finally {
    await releaseLock(lockKey, lockToken);
  }
}

export async function GET() {
  try {
    const reservations = await prisma.reservation.findMany({
      include: {
        product: { select: { name: true, sku: true, imageUrl: true, price: true } },
        warehouse: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(
      reservations.map((r) => ({
        id: r.id,
        productName: r.product.name,
        warehouseName: r.warehouse.name,
        quantity: r.quantity,
        status: r.status,
        expiresAt: r.expiresAt.toISOString(),
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    console.error("[GET /api/reservations]", err);
    return NextResponse.json({ error: "Failed to fetch reservations" }, { status: 500 });
  }
}
