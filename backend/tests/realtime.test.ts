import { beforeEach, describe, expect, it } from "vitest";
import { handleServerEvent, sessionConfig, setCallPhone } from "@/lib/agent/realtime";
import type { CallState } from "@/lib/agent/realtime-tools";
import { prisma } from "@/lib/db";
import { zonedToUtc } from "@/lib/time";
import { resetDatabase, seedPilot } from "../prisma/seed-data";

const NOW = zonedToUtc("2026-11-22", "13:00"); // a Sunday, open
let call: { restaurantId: string; callSessionId: string; state: CallState };

beforeEach(async () => {
  await resetDatabase(prisma);
  const restaurant = await seedPilot(prisma);
  const session = await prisma.callSession.create({ data: { restaurantId: restaurant.id } });
  call = { restaurantId: restaurant.id, callSessionId: session.id, state: {} };
});

const done = (name: string, args: object) => ({
  type: "response.done",
  response: { output: [{ type: "function_call", name, call_id: "call_1", arguments: JSON.stringify(args) }] },
});

describe("realtime sideband", () => {
  it("offers on-screen booking tools and keeps the restaurant out of their parameters", async () => {
    const config = await sessionConfig(call.restaurantId, NOW);
    const names = config.tools.map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(["request_phone", "show_booking_summary", "save_booking"]));
    expect(names).not.toContain("create_booking");
    expect(JSON.stringify(config.tools)).not.toContain("restaurantId");
  });

  const booking = { customerName: "דנה", date: "2026-11-23", time: "19:00", partySize: 2, area: "ANY" };
  const run = async (name: string, args: object = {}) => {
    const sent: any[] = [];
    await handleServerEvent(done(name, args), call, (m) => sent.push(m), NOW);
    return { result: JSON.parse(sent[0].item.output), types: sent.map((m) => m.type) };
  };
  const customerSpeaks = () => handleServerEvent({ type: "conversation.item.added", item: { role: "user" } }, call, () => {}, NOW);
  const saved = () => prisma.booking.findMany({ where: { callSessionId: call.callSessionId, status: "CONFIRMED" } });

  it("opens the phone window and waits for the customer to type", async () => {
    const { result, types } = await run("request_phone");
    expect(result.ui).toBe("phone");
    expect(types).toEqual(["conversation.item.create"]);
  });

  it("saves exactly what the card showed, with the typed phone, only after an answer", async () => {
    call.state.phone = "0501234567";
    const shown = await run("show_booking_summary", { ...booking, phone: "0599999999" });
    expect(shown.result).toMatchObject({ ok: true, ui: "summary", details: { phone: "0501234567", time: "19:00" } });
    expect(shown.types).toEqual(["conversation.item.create", "response.create"]);
    expect(await saved()).toHaveLength(0);

    expect((await run("save_booking")).result.reason).toBe("not_approved");
    expect(await saved()).toHaveLength(0);

    await customerSpeaks();
    expect((await run("save_booking", { time: "21:00" })).result).toMatchObject({ ok: true, ui: "saved" });
    expect(await saved()).toMatchObject([{ phone: "0501234567", time: "19:00", customerName: "דנה" }]);

    // the same card cannot be saved twice
    expect((await run("save_booking")).result.reason).toBe("nothing_shown");
    expect(await saved()).toHaveLength(1);
  });

  it("shows no card without a phone number or a free table, and nothing can be saved then", async () => {
    expect((await run("show_booking_summary", booking)).result.reason).toBe("phone_missing");
    call.state.phone = "0501234567";
    expect((await run("show_booking_summary", { ...booking, time: "05:00" })).result.ok).toBe(false);
    await customerSpeaks();
    expect((await run("save_booking")).result.reason).toBe("nothing_shown");
    expect((await run("create_booking", { ...booking, phone: "0501234567" })).result.ok).toBe(false);
    expect(await saved()).toHaveLength(0);
  });

  it("looks bookings up by the typed phone, and refuses a phone for a call that is not live", async () => {
    call.state.phone = "0501234567";
    expect((await run("find_booking", { customerName: "דנה" })).result).toEqual({ ok: true, bookings: [] });
    expect(setCallPhone("no-such-call", "0501234567")).toBe("no_call");
  });

  it("does not ask for another reply after end_call, and ignores other events", async () => {
    const sent: any[] = [];
    await handleServerEvent(done("end_call", {}), call, (m) => sent.push(m), NOW);
    await handleServerEvent({ type: "response.created" }, call, (m) => sent.push(m), NOW);
    expect(sent.map((m) => m.type)).toEqual(["conversation.item.create"]);
  });
});
