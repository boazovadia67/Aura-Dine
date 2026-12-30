// Tools of a realtime call. The customer has a screen there: the phone number is typed into a window and kept on
// the server, and a booking is saved exactly as it was shown on the details card, never from later model input.
import { z } from "zod";
import { checkAvailability, normalizePhone } from "../booking/service";
import { hebrewDate } from "../time";
import { runTool, toolDefinitions, TOOLS, type AgentContext, type ToolEffects } from "./tools";

const booking = TOOLS.create_booking.schema;
type Booking = z.infer<typeof booking>;

/** What the server remembers about one live call. */
export interface CallState {
  phone?: string; // typed by the customer
  summary?: Booking; // shown on the card and waiting for approval
  answered?: boolean; // the customer said or pressed something since the card appeared
}

const dictatedPhone = z.string().optional().describe("להשאיר ריק. רק אם הלקוח לא יכול להקליד והכתיב את המספר בקול");
const Summary = booking.extend({ customerName: z.string().trim().min(2).describe("שם הלקוח"), phone: dictatedPhone });

const definition = (name: string, description: string, schema: z.ZodObject) => {
  const { $schema: _s, ...parameters } = z.toJSONSchema(schema) as Record<string, unknown>;
  return { type: "function" as const, name, description, parameters };
};

export function realtimeToolDefinitions() {
  const shared = toolDefinitions()
    .filter((t) => t.name !== "create_booking") // replaced by the card and save_booking
    .map((t) => {
      const schema = (TOOLS as Record<string, { schema: z.ZodObject }>)[t.name].schema;
      return definition(t.name, t.description ?? "", "phone" in schema.shape ? schema.extend({ phone: dictatedPhone }) : schema);
    });
  return [
    ...shared,
    definition("request_phone", "פותח ללקוח חלונית להקלדת מספר טלפון. המספר נשמר במערכת ומשמש אוטומטית את שאר הכלים.", z.object({})),
    definition("show_booking_summary", "מציג ללקוח על המסך את כל פרטי ההזמנה לאישור. ההזמנה עדיין לא נשמרה.", Summary),
    definition("save_booking", "שומר את ההזמנה שמוצגת על המסך. להפעיל רק אחרי שהלקוח אישר. ההזמנה נשמרה רק אם התוצאה ok: true.", z.object({})),
  ];
}

/** Results with a `ui` field also drive the call screen, which sees every tool result. */
export async function runRealtimeTool(name: string, input: unknown, ctx: AgentContext, effects: ToolEffects, state: CallState) {
  const result = (value: object) => ({ content: JSON.stringify(value), isError: false });

  if (name === "request_phone") return result({ ok: true, ui: "phone" });

  if (name === "show_booking_summary") {
    const parsed = Summary.safeParse(input);
    if (!parsed.success) return { content: JSON.stringify({ error: "invalid_input", issues: parsed.error.issues.map((i) => i.path.join(".")) }), isError: true };
    const phone = state.phone ?? normalizePhone(parsed.data.phone ?? "");
    if (!phone) return result({ ok: false, reason: "phone_missing", detail: "הפעל request_phone" });
    const details = { ...parsed.data, phone };
    try {
      const check = await checkAvailability({ restaurantId: ctx.restaurantId, now: ctx.now, ...details });
      if (!check.ok) return result(check);
    } catch (e) {
      console.error("show_booking_summary failed", e);
      return { content: JSON.stringify({ error: "system_error" }), isError: true };
    }
    state.summary = details;
    state.answered = false;
    return result({ ok: true, ui: "summary", details: { ...details, dateHebrew: hebrewDate(details.date) } });
  }

  if (name === "save_booking") {
    if (!state.summary) return result({ ok: false, reason: "nothing_shown", detail: "הפעל קודם show_booking_summary" });
    if (!state.answered) return result({ ok: false, reason: "not_approved", detail: "הלקוח עוד לא אישר. שאל אותו וחכה לתשובה" });
    const saved = await runTool("create_booking", state.summary, ctx, effects);
    if (!saved.isError && JSON.parse(saved.content).ok) {
      state.summary = undefined;
      return result({ ...JSON.parse(saved.content), ui: "saved" });
    }
    return saved;
  }

  if (name === "create_booking") return result({ ok: false, reason: "use_save_booking" });
  const takesPhone = "phone" in ((TOOLS as Record<string, { schema: z.ZodObject }>)[name]?.schema.shape ?? {});
  return runTool(name, takesPhone && state.phone ? { ...(input as object), phone: state.phone } : input, ctx, effects);
}
