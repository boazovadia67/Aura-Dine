// Pilot restaurant used by `npm run db:seed` and by the test suite.
import bcrypt from "bcryptjs";
import type { PrismaClient } from "../src/generated/prisma/client";

// Dev/test-only manager logins: each demo restaurant uses its username as the password
// (admin-italy, admin-asian, admin-russia, admin-bavaria). Never deploy a database seeded with these.
export const PILOT_MANAGER_EMAIL = "admin-italy";
export const PILOT_MANAGER_PASSWORD = "admin-italy";
export const ASIAN_MANAGER_PASSWORD = "admin-asian";

export const PILOT_TABLES = [
  { label: "T1", seats: 2, area: "INSIDE" },
  { label: "T2", seats: 2, area: "INSIDE" },
  { label: "T3", seats: 4, area: "INSIDE" },
  { label: "T4", seats: 4, area: "INSIDE" },
  { label: "T5", seats: 6, area: "INSIDE" },
  { label: "T6", seats: 8, area: "INSIDE" },
  { label: "P1", seats: 2, area: "OUTSIDE" },
  { label: "P2", seats: 4, area: "OUTSIDE" },
];

// weekday 0 = Sunday
export const PILOT_HOURS = [
  { weekday: 0, closed: false, open: "12:00", close: "23:00" },
  { weekday: 1, closed: false, open: "12:00", close: "23:00" },
  { weekday: 2, closed: false, open: "12:00", close: "23:00" },
  { weekday: 3, closed: false, open: "12:00", close: "23:00" },
  { weekday: 4, closed: false, open: "12:00", close: "23:30" },
  { weekday: 5, closed: false, open: "11:00", close: "16:00" },
  { weekday: 6, closed: false, open: "19:00", close: "23:30" },
];

// Second demo restaurant (Russian cuisine). Used by `npm run db:seed` only, not by the tests.
export const RUSSIAN_MANAGER_EMAIL = "admin-russia";
export const RUSSIAN_MANAGER_PASSWORD = "admin-russia";

export const RUSSIAN_TABLES = [
  { label: "A1", seats: 2, area: "INSIDE" },
  { label: "A2", seats: 2, area: "INSIDE" },
  { label: "A3", seats: 4, area: "INSIDE" },
  { label: "A4", seats: 4, area: "INSIDE" },
  { label: "A5", seats: 6, area: "INSIDE" },
  { label: "A6", seats: 10, area: "INSIDE" },
  { label: "G1", seats: 4, area: "OUTSIDE" },
];

export const RUSSIAN_HOURS = [
  { weekday: 0, closed: false, open: "13:00", close: "23:30" },
  { weekday: 1, closed: false, open: "13:00", close: "23:30" },
  { weekday: 2, closed: false, open: "13:00", close: "23:30" },
  { weekday: 3, closed: false, open: "13:00", close: "23:30" },
  { weekday: 4, closed: false, open: "13:00", close: "00:00" },
  { weekday: 5, closed: false, open: "11:00", close: "16:00" },
  { weekday: 6, closed: false, open: "20:00", close: "00:00" },
];

export async function resetDatabase(prisma: PrismaClient) {
  await prisma.tableSlot.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.callbackRequest.deleteMany();
  await prisma.callSession.deleteMany();
  await prisma.smsLog.deleteMany();
  await prisma.passwordResetCode.deleteMany();
  await prisma.managerAccount.deleteMany();
  await prisma.emailLog.deleteMany();
  await prisma.hoursException.deleteMany();
  await prisma.weeklyHours.deleteMany();
  await prisma.table.deleteMany();
  await prisma.restaurant.deleteMany();
}

export async function seedPilot(prisma: PrismaClient) {
  const restaurant = await prisma.restaurant.create({
    data: {
      slug: "aura-trattoria",
      name: "Trattoria Aura",
      imageUrl: "/restaurants/aura-trattoria.jpg",
      cuisine: "איטלקי",
      city: "תל אביב",
      kosher: "לא כשר",
      address: "רחוב נחלת בנימין 42, תל אביב",
      parking: "חניון ציבורי בגרוזנברג 5, כשתי דקות הליכה. אין חניה פרטית למסעדה.",
      phone: "03-5550000",
      menuUrl: "https://example.com/aura-trattoria/menu",
      seatingMinutes: 90,
      bookingDaysAhead: 14,
      cancelCutoffMinutes: 120,
      cancellationPolicyText: "ניתן לבטל או לשנות הזמנה עד שעתיים לפני מועד ההגעה.",
      personaStyle: "warm",
      tables: { create: PILOT_TABLES },
      weeklyHours: { create: PILOT_HOURS },
    },
  });
  await prisma.managerAccount.create({
    data: {
      restaurantId: restaurant.id,
      email: PILOT_MANAGER_EMAIL,
      passwordHash: await bcrypt.hash(PILOT_MANAGER_PASSWORD, 10),
    },
  });
  return restaurant;
}

export async function seedRussian(prisma: PrismaClient) {
  const restaurant = await prisma.restaurant.create({
    data: {
      slug: "aura-moskva",
      name: "בבושקה אקספרס",
      imageUrl: "/restaurants/aura-moskva.jpg",
      imagePosition: "center 80%", // show the laid table and velvet chairs
      cuisine: "רוסי",
      city: "תל אביב",
      kosher: "לא כשר",
      address: "רחוב אלנבי 58, תל אביב",
      parking: "חניון הכרמל, כשלוש דקות הליכה. אין חניה פרטית למסעדה.",
      phone: "03-5550001",
      menuUrl: "https://example.com/aura-moskva/menu",
      seatingMinutes: 120,
      bookingDaysAhead: 14,
      cancelCutoffMinutes: 180,
      cancellationPolicyText: "ניתן לבטל או לשנות הזמנה עד שלוש שעות לפני מועד ההגעה.",
      personaStyle: "warm",
      tables: { create: RUSSIAN_TABLES },
      weeklyHours: { create: RUSSIAN_HOURS },
    },
  });
  await prisma.managerAccount.create({
    data: {
      restaurantId: restaurant.id,
      email: RUSSIAN_MANAGER_EMAIL,
      passwordHash: await bcrypt.hash(RUSSIAN_MANAGER_PASSWORD, 10),
    },
  });
  return restaurant;
}

// Second restaurant: Asian, kosher, closed on Saturday.
export const ASIAN_MANAGER_EMAIL = "admin-asian";

export const ASIAN_TABLES = [
  { label: "A1", seats: 2, area: "INSIDE" },
  { label: "A2", seats: 2, area: "INSIDE" },
  { label: "A3", seats: 4, area: "INSIDE" },
  { label: "A4", seats: 4, area: "INSIDE" },
  { label: "A5", seats: 6, area: "INSIDE" },
  { label: "A6", seats: 8, area: "INSIDE" },
  { label: "O1", seats: 4, area: "OUTSIDE" },
  { label: "O2", seats: 6, area: "OUTSIDE" },
];

export const ASIAN_HOURS = [
  { weekday: 0, closed: false, open: "12:00", close: "23:00" },
  { weekday: 1, closed: false, open: "12:00", close: "23:00" },
  { weekday: 2, closed: false, open: "12:00", close: "23:00" },
  { weekday: 3, closed: false, open: "12:00", close: "23:00" },
  { weekday: 4, closed: false, open: "12:00", close: "23:00" },
  { weekday: 5, closed: false, open: "11:00", close: "15:00" },
  { weekday: 6, closed: true, open: "12:00", close: "23:00" },
];

export async function seedAsian(prisma: PrismaClient) {
  const restaurant = await prisma.restaurant.create({
    data: {
      slug: "lotus-asian-kitchen",
      name: "Lotus Asian Kitchen",
      imageUrl: "/restaurants/lotus-asian-kitchen.jpg",
      cuisine: "אסייתי",
      city: "ירושלים",
      kosher: "כשר",
      address: "רחוב יפו 100, ירושלים",
      parking: "חניון בנייני האומה, כחמש דקות הליכה. אפשר גם להגיע ברכבת הקלה.",
      phone: "02-5550000",
      menuUrl: "https://example.com/lotus-asian-kitchen/menu",
      seatingMinutes: 90,
      bookingDaysAhead: 14,
      cancelCutoffMinutes: 120,
      cancellationPolicyText: "ניתן לבטל או לשנות הזמנה עד שעתיים לפני מועד ההגעה.",
      personaStyle: "warm",
      tables: { create: ASIAN_TABLES },
      weeklyHours: { create: ASIAN_HOURS },
    },
  });
  await prisma.managerAccount.create({
    data: {
      restaurantId: restaurant.id,
      email: ASIAN_MANAGER_EMAIL,
      passwordHash: await bcrypt.hash(ASIAN_MANAGER_PASSWORD, 10),
    },
  });
  return restaurant;
}

// Fourth demo restaurant: Bavarian beer hall with a beer garden outside.
export const BAVARIAN_MANAGER_EMAIL = "admin-bavaria";
export const BAVARIAN_MANAGER_PASSWORD = "admin-bavaria";

export const BAVARIAN_TABLES = [
  { label: "B1", seats: 2, area: "INSIDE" },
  { label: "B2", seats: 4, area: "INSIDE" },
  { label: "B3", seats: 4, area: "INSIDE" },
  { label: "B4", seats: 6, area: "INSIDE" },
  { label: "B5", seats: 10, area: "INSIDE" },
  { label: "G1", seats: 4, area: "OUTSIDE" },
  { label: "G2", seats: 6, area: "OUTSIDE" },
  { label: "G3", seats: 8, area: "OUTSIDE" },
];

export const BAVARIAN_HOURS = [
  { weekday: 0, closed: false, open: "12:00", close: "23:30" },
  { weekday: 1, closed: false, open: "12:00", close: "23:30" },
  { weekday: 2, closed: false, open: "12:00", close: "23:30" },
  { weekday: 3, closed: false, open: "12:00", close: "23:30" },
  { weekday: 4, closed: false, open: "12:00", close: "00:30" },
  { weekday: 5, closed: false, open: "12:00", close: "00:30" },
  { weekday: 6, closed: false, open: "12:00", close: "23:30" },
];

// Fifth demo restaurant: vegetarian, kosher, closed on Saturday (Shabbat).
export const VEGETARIAN_MANAGER_EMAIL = "admin-veggie";
export const VEGETARIAN_MANAGER_PASSWORD = "admin-veggie";

export const VEGETARIAN_TABLES = [
  { label: "V1", seats: 2, area: "INSIDE" },
  { label: "V2", seats: 2, area: "INSIDE" },
  { label: "V3", seats: 4, area: "INSIDE" },
  { label: "V4", seats: 4, area: "INSIDE" },
  { label: "V5", seats: 6, area: "INSIDE" },
  { label: "V6", seats: 8, area: "INSIDE" },
  { label: "P1", seats: 2, area: "OUTSIDE" },
  { label: "P2", seats: 4, area: "OUTSIDE" },
];

export const VEGETARIAN_HOURS = [
  { weekday: 0, closed: false, open: "12:00", close: "22:30" },
  { weekday: 1, closed: false, open: "12:00", close: "22:30" },
  { weekday: 2, closed: false, open: "12:00", close: "22:30" },
  { weekday: 3, closed: false, open: "12:00", close: "22:30" },
  { weekday: 4, closed: false, open: "12:00", close: "23:00" },
  { weekday: 5, closed: false, open: "09:00", close: "15:00" },
  { weekday: 6, closed: true, open: "12:00", close: "22:30" },
];

export async function seedVegetarian(prisma: PrismaClient) {
  const restaurant = await prisma.restaurant.create({
    data: {
      slug: "green-leaf-kitchen",
      name: "Green Leaf Kitchen",
      imageUrl: "/restaurants/green-leaf-kitchen.jpg",
      imagePosition: "center 45%", // portrait top-down photo: keep the dishes in the wide crop
      cuisine: "צמחוני",
      city: "תל אביב",
      kosher: "כשר",
      address: "רחוב שינקין 24, תל אביב",
      parking: "חניון גן העיר, כארבע דקות הליכה. אין חניה פרטית למסעדה.",
      phone: "03-5550002",
      menuUrl: "https://example.com/green-leaf-kitchen/menu",
      seatingMinutes: 90,
      bookingDaysAhead: 14,
      cancelCutoffMinutes: 120,
      cancellationPolicyText: "ניתן לבטל או לשנות הזמנה עד שעתיים לפני מועד ההגעה.",
      personaStyle: "warm",
      tables: { create: VEGETARIAN_TABLES },
      weeklyHours: { create: VEGETARIAN_HOURS },
    },
  });
  await prisma.managerAccount.create({
    data: {
      restaurantId: restaurant.id,
      email: VEGETARIAN_MANAGER_EMAIL,
      passwordHash: await bcrypt.hash(VEGETARIAN_MANAGER_PASSWORD, 10),
    },
  });
  return restaurant;
}

// Sixth demo restaurant: Yemenite home-style food in Kerem HaTeimanim, kosher, closed on Saturday (Shabbat).
export const YEMENITE_MANAGER_EMAIL = "admin-yemen";
export const YEMENITE_MANAGER_PASSWORD = "admin-yemen";

export const YEMENITE_TABLES = [
  { label: "Y1", seats: 2, area: "INSIDE" },
  { label: "Y2", seats: 2, area: "INSIDE" },
  { label: "Y3", seats: 4, area: "INSIDE" },
  { label: "Y4", seats: 4, area: "INSIDE" },
  { label: "Y5", seats: 8, area: "INSIDE" },
  { label: "S1", seats: 2, area: "OUTSIDE" },
  { label: "S2", seats: 4, area: "OUTSIDE" },
];

export const YEMENITE_HOURS = [
  { weekday: 0, closed: false, open: "11:00", close: "22:00" },
  { weekday: 1, closed: false, open: "11:00", close: "22:00" },
  { weekday: 2, closed: false, open: "11:00", close: "22:00" },
  { weekday: 3, closed: false, open: "11:00", close: "22:00" },
  { weekday: 4, closed: false, open: "11:00", close: "23:00" },
  { weekday: 5, closed: false, open: "09:00", close: "14:00" },
  { weekday: 6, closed: true, open: "11:00", close: "22:00" },
];

export async function seedYemenite(prisma: PrismaClient) {
  const restaurant = await prisma.restaurant.create({
    data: {
      slug: "mataamei-hakerem",
      name: "מטעמי אבא שמעון",
      imageUrl: "/restaurants/mataamei-hakerem.jpg",
      cuisine: "תימני עממי",
      city: "תל אביב",
      kosher: "כשר",
      address: "רחוב רבי מאיר 12, כרם התימנים, תל אביב",
      parking: "חניון הכרמל, כארבע דקות הליכה. אין חניה פרטית למסעדה.",
      phone: "03-5550003",
      menuUrl: "https://example.com/mataamei-hakerem/menu",
      seatingMinutes: 90,
      bookingDaysAhead: 14,
      cancelCutoffMinutes: 120,
      cancellationPolicyText: "ניתן לבטל או לשנות הזמנה עד שעתיים לפני מועד ההגעה.",
      personaStyle: "casual",
      tables: { create: YEMENITE_TABLES },
      weeklyHours: { create: YEMENITE_HOURS },
    },
  });
  await prisma.managerAccount.create({
    data: {
      restaurantId: restaurant.id,
      email: YEMENITE_MANAGER_EMAIL,
      passwordHash: await bcrypt.hash(YEMENITE_MANAGER_PASSWORD, 10),
    },
  });
  return restaurant;
}

export async function seedBavarian(prisma: PrismaClient) {
  const restaurant = await prisma.restaurant.create({
    data: {
      slug: "bavaria-san-mia",
      name: "Bavaria San Mia",
      imageUrl: "/restaurants/bavaria-san-mia.webp",
      imagePosition: "center 12%", // keep the chef's face in the wide crop
      cuisine: "בווארי",
      city: "חיפה",
      kosher: "לא כשר",
      address: "שדרות בן גוריון 30, חיפה",
      parking: "חניה ציבורית ברחוב, ובחניון המושבה הגרמנית במרחק שתי דקות הליכה.",
      phone: "04-5550000",
      menuUrl: "https://example.com/bavaria-san-mia/menu",
      seatingMinutes: 120,
      bookingDaysAhead: 14,
      cancelCutoffMinutes: 120,
      cancellationPolicyText: "ניתן לבטל או לשנות הזמנה עד שעתיים לפני מועד ההגעה.",
      personaStyle: "casual",
      tables: { create: BAVARIAN_TABLES },
      weeklyHours: { create: BAVARIAN_HOURS },
    },
  });
  await prisma.managerAccount.create({
    data: {
      restaurantId: restaurant.id,
      email: BAVARIAN_MANAGER_EMAIL,
      passwordHash: await bcrypt.hash(BAVARIAN_MANAGER_PASSWORD, 10),
    },
  });
  return restaurant;
}

/** All demo restaurants, into an empty database. */
export async function seedAll(prisma: PrismaClient) {
  return [
    await seedPilot(prisma),
    await seedAsian(prisma),
    await seedRussian(prisma),
    await seedBavarian(prisma),
    await seedVegetarian(prisma),
    await seedYemenite(prisma),
  ];
}
