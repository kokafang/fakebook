import type { LeadInstrument, LeadInstrumentId } from "../types";

export const LEAD_INSTRUMENTS: LeadInstrument[] = [
  { id: "flute", label: "Flute" },
  { id: "vibraphone", label: "Vibraphone" },
  { id: "muted_trumpet", label: "Muted Trumpet" },
  { id: "lead_1_square", label: "Square Lead" },
  { id: "pad_1_new_age", label: "New Age Pad" }
];

export function getLeadInstrumentById(id: LeadInstrumentId): LeadInstrument {
  return LEAD_INSTRUMENTS.find((instrument) => instrument.id === id) ?? LEAD_INSTRUMENTS[0];
}
