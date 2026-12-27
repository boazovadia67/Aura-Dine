import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { EXTRA_RESTAURANTS, resetDatabase, seedExtra } from "../prisma/seed-data";

const SLUG = "casa-luna";
const photo = () => EXTRA_RESTAURANTS.find((r) => r.slug === SLUG)!.imageUrl;
const imageOf = async () => (await prisma.restaurant.findUniqueOrThrow({ where: { slug: SLUG } })).imageUrl;

beforeEach(async () => {
  await resetDatabase(prisma);
  await seedExtra(prisma);
});

describe("seedExtra on an existing database", () => {
  it("swaps an old placeholder illustration for the photo", async () => {
    await prisma.restaurant.update({ where: { slug: SLUG }, data: { imageUrl: "/restaurants/casa-luna.svg" } });
    await seedExtra(prisma);
    expect(await imageOf()).toBe(photo());
  });

  it("keeps a picture a manager uploaded", async () => {
    await prisma.restaurant.update({ where: { slug: SLUG }, data: { imageUrl: "/media/uploads/casa-luna/mine.jpg" } });
    await seedExtra(prisma);
    expect(await imageOf()).toBe("/media/uploads/casa-luna/mine.jpg");
  });
});
