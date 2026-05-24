// src/types/index.ts
import { z } from "zod";

export const ReserveSchema = z.object({
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  quantity: z.number().int().positive().max(100),
});
export type ReserveInput = z.infer<typeof ReserveSchema>;

export const ReservationStatusEnum = z.enum([
  "PENDING",
  "CONFIRMED",
  "RELEASED",
]);
export type ReservationStatus = z.infer<typeof ReservationStatusEnum>;

export interface StockLevelDTO {
  warehouseId: string;
  warehouseName: string;
  warehouseLocation: string;
  totalUnits: number;
  reserved: number;
  available: number;
}

export interface ProductDTO {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  stockLevels: StockLevelDTO[];
  totalAvailable: number;
}

export interface ReservationDTO {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  productImage: string | null;
  productPrice: string;
  warehouseId: string;
  warehouseName: string;
  quantity: number;
  status: ReservationStatus;
  expiresAt: string;
  confirmedAt: string | null;
  releasedAt: string | null;
  createdAt: string;
}

export interface ApiError {
  error: string;
  code?: string;
}
