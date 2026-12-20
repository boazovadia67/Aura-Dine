import { beforeEach, describe, expect, it } from "vitest";
import { handleServerEvent, sessionConfig } from "@/lib/agent/realtime";
import { prisma } from "@/lib/db";
import { zonedToUtc } from "@/lib/time";
import { resetDatabase, seedPilot } from "../prisma/seed-data";

const NOW = zonedToUtc("2026-11-22", "13:00"); // a Sunday, open
let call: { restaurantId: string; callSessionId: string };

beforeEach(async () => {
  await resetDatabase(prisma);
  const restaurant = await seedPilot(prisma);
  const session = await prisma.callSession.create({ data: { restaurantId: restaurant.id } });
  call = { restaurantId: restaurant.id, callSessionId: session.id };
});

const done = (name: string, args: object) => ({
  type: "response.done",
  response: { output: [{ type: "function_call", name, call_id: "call_1", arguments: JSON.stringify(args) }] },
});

describe("realtime sideband", () => {
  it("offers the same tools and keeps the restaurant out of their parameters", async () => {
    const config = await sessionConfig(call.restaurantId, NOW);
    expect(config.tools.map((t) => t.name)).toContain("create_booking");
    expect(JSON.stringify(config.tools)).not.toContain("restaurantId");
  });

  it("saves a booking, returns the result and asks for a reply", async () => {
    const sent: any[] = [];
    await handleServerEvent(
      done("create_booking", { customerName: "דנה", phone: "0501234567", date: "2026-11-23", time: "19:00", partySize: 2, area: "ANY" }),
      call,
      (m) => sent.push(m),
      NOW,
    );
    expect(await prisma.booking.count({ where: { callSessionId: call.callSessionId, status: "CONFIRMED" } })).toBe(1);
    expect(sent.map((m) => m.type)).toEqual(["conversation.item.create", "response.create"]);
    expect(JSON.parse(sent[0].item.output).ok).toBe(true);
  });

  it("does not ask for another reply after end_call, and ignores other events", async () => {
    const sent: any[] = [];
    await handleServerEvent(done("end_call", {}), call, (m) => sent.push(m), NOW);
    await handleServerEvent({ type: "response.created" }, call, (m) => sent.push(m), NOW);
    expect(sent.map((m) => m.type)).toEqual(["conversation.item.create"]);
  });
});
