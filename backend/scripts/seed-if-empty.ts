// Runs on every deploy: loads the demo restaurants only into an empty database, so bookings survive redeploys.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "../src/lib/db";
import { seedAll, seedExtra } from "../prisma/seed-data";

if ((await prisma.restaurant.count()) === 0) {
  await seedAll(prisma);
  console.log("Seeded the demo restaurants into an empty database.");
} else {
  const added = await seedExtra(prisma);
  if (added.length) console.log(`Added demo restaurants: ${added.map((r) => r.slug).join(", ")}.`);
}

// The demo manager passwords equal the usernames and are public in the repository, so a deployed site replaces them.
if (process.env.RAILWAY_ENVIRONMENT_NAME) {
  for (const account of await prisma.managerAccount.findMany()) {
    if (!(await bcrypt.compare(account.email, account.passwordHash))) continue;
    const password = process.env.SEED_MANAGER_PASSWORD || randomBytes(24).toString("hex");
    await prisma.managerAccount.update({ where: { id: account.id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  }
}
await prisma.$disconnect();
