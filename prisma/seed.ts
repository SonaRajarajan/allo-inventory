// prisma/seed.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clean up existing data
  await prisma.reservation.deleteMany();
  await prisma.stockLevel.deleteMany();
  await prisma.product.deleteMany();
  await prisma.warehouse.deleteMany();

  // Create warehouses
  const [wh1, wh2, wh3] = await Promise.all([
    prisma.warehouse.create({
      data: { name: "Mumbai Central", location: "Mumbai, Maharashtra" },
    }),
    prisma.warehouse.create({
      data: { name: "Delhi North Hub", location: "Delhi NCR" },
    }),
    prisma.warehouse.create({
      data: { name: "Bangalore Tech Park", location: "Bangalore, Karnataka" },
    }),
  ]);

  // Create products with pixel-art themed items
  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: "Pixel Sword - Iron Edition",
        sku: "PIXEL-SWORD-001",
        description:
          "A legendary 8-bit iron sword. Forged in the fires of the digital realm. +15 ATK, +5 DEF.",
        price: 2499.0,
        imageUrl:
          "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=400&q=80",
      },
    }),
    prisma.product.create({
      data: {
        name: "Magic Potion - HP Restore",
        sku: "MAGIC-POTION-042",
        description:
          "Restores 500 HP instantly. Brewed by the ancient pixel wizards. Tastes like strawberry bytes.",
        price: 899.0,
        imageUrl:
          "https://images.unsplash.com/photo-1607344645866-009c320b63e0?w=400&q=80",
      },
    }),
    prisma.product.create({
      data: {
        name: "Crystal Shield - Rare",
        sku: "CRYSTAL-SHIELD-007",
        description:
          "Block 80% of incoming damage. Crafted from compressed pixel crystals. Glows in the dark.",
        price: 5999.0,
        imageUrl:
          "https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?w=400&q=80",
      },
    }),
    prisma.product.create({
      data: {
        name: "Speed Boots - Mercury",
        sku: "SPEED-BOOTS-033",
        description:
          "+200% movement speed. Warning: may cause temporal displacement. 8-bit wing not included.",
        price: 3799.0,
        imageUrl:
          "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80",
      },
    }),
    prisma.product.create({
      data: {
        name: "Dark Bow - Shadow Archer",
        sku: "DARK-BOW-019",
        description:
          "Silent and deadly. Fires pixel arrows at 60fps. Crit rate: 45%. Shadow damage.",
        price: 4299.0,
        imageUrl:
          "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400&q=80",
      },
    }),
    prisma.product.create({
      data: {
        name: "Mana Crystal - Legendary",
        sku: "MANA-CRYSTAL-888",
        description:
          "Infinite mana for 10 minutes. Ultra rare drop. Only 3 exist in the known digital universe.",
        price: 12999.0,
        imageUrl:
          "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&q=80",
      },
    }),
  ]);

  // Create stock levels
  const stockData = [
    // Pixel Sword
    { product: products[0], warehouse: wh1, total: 15, reserved: 0 },
    { product: products[0], warehouse: wh2, total: 8, reserved: 0 },
    { product: products[0], warehouse: wh3, total: 3, reserved: 0 },
    // Magic Potion
    { product: products[1], warehouse: wh1, total: 50, reserved: 0 },
    { product: products[1], warehouse: wh2, total: 30, reserved: 0 },
    { product: products[1], warehouse: wh3, total: 20, reserved: 0 },
    // Crystal Shield
    { product: products[2], warehouse: wh1, total: 5, reserved: 0 },
    { product: products[2], warehouse: wh2, total: 2, reserved: 0 },
    // Speed Boots
    { product: products[3], warehouse: wh1, total: 12, reserved: 0 },
    { product: products[3], warehouse: wh3, total: 7, reserved: 0 },
    // Dark Bow
    { product: products[4], warehouse: wh2, total: 9, reserved: 0 },
    { product: products[4], warehouse: wh3, total: 4, reserved: 0 },
    // Mana Crystal - ultra rare, low stock
    { product: products[5], warehouse: wh1, total: 1, reserved: 0 },
    { product: products[5], warehouse: wh2, total: 1, reserved: 0 },
  ];

  for (const s of stockData) {
    await prisma.stockLevel.create({
      data: {
        productId: s.product.id,
        warehouseId: s.warehouse.id,
        totalUnits: s.total,
        reserved: s.reserved,
      },
    });
  }

  console.log(
    `✅ Seeded ${products.length} products across ${[wh1, wh2, wh3].length} warehouses`
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
