// Shapes of the backend's JSON answers. Dates arrive as ISO strings.
import type { SealedLiveQuery } from "@neon/realtime/client";

export type AvailabilityVersion = { id: string; version: string };
export type HoursRow = { days: string; hours: string };
export type RestaurantCard = {
  id: string; slug: string; name: string; imageUrl: string; cuisine: string; city: string; kosher: string; hours: HoursRow[];
};
export type RestaurantDetails = RestaurantCard & {
  imagePosition: string; address: string; parking: string; availability: AvailabilityOverview;
  live: { url: string; sealed: SealedLiveQuery<AvailabilityVersion> } | null;
};
export type DayAvailability = {
  date: string; dayLabel: string; dateLabel: string; closed: boolean; hours: string | null;
  byParty: Record<number, { INSIDE: string[]; OUTSIDE: string[] }>;
};
export type AvailabilityOverview = {
  openNow: boolean; areas: { INSIDE: boolean; OUTSIDE: boolean }; partySizes: number[]; seatingMinutes: number; days: DayAvailability[];
};
export type Booking = {
  id: string; time: string; customerName: string; phone: string; partySize: number; area: string; code: string;
  status: string; startAt: string; table: { label: string };
};
export type Table = { id: string; label: string; seats: number; area: string; active: boolean };
export type WeeklyHours = { weekday: number; closed: boolean; open: string; close: string };
export type HoursException = { id: string; date: string; closed: boolean; open: string | null; close: string | null; note: string };
export type Settings = {
  name: string; imageUrl: string;
  seatingMinutes: number; cancelCutoffMinutes: number | null; cancellationPolicyText: string; personaStyle: string;
  menuUrl: string | null; parking: string; allowBookingWhenClosed: boolean;
};
export type Callback = { id: string; name: string; phone: string; reason: string; handled: boolean; createdAt: string };
export type Sms = { id: string; kind: string; phone: string; body: string; sentAt: string };
