import type { Dict } from "@/lib/i18n";
import type { HotelFee } from "./fees";
import { resolveMeals } from "./meals";

/** The reader facing meal line in the reader's language. Unknown plans show the hotel's own words, never a guess. */
export function mealLabel(t: Pick<Dict, "board" | "meals">, board: string | null | undefined, tier?: string | null, alcoholFree?: boolean, hotelText?: string | null): string {
  const code = board ?? "UNK";
  if (code === "AI" && tier == null && hotelText) { const m = resolveMeals("AI", hotelText); tier = m.tier; alcoholFree = alcoholFree || m.alcoholFree; }
  if (code === "AI") return (tier === "ultra" ? t.meals.ultra : tier === "soft" ? t.meals.soft : t.board.AI) + (alcoholFree ? `, ${t.meals.alcoholFree}` : "");
  if ((code === "UNK" || code === "RD") && hotelText) return t.meals.hotelSays(hotelText);
  return t.board[code] ?? t.board.UNK!;
}

/** One line per fee: "City tax: EUR 3.50 per person per night", or the hotel's words when there is no amount. */
export function feeLines(t: Pick<Dict, "meals">, fees: HotelFee[] | null | undefined): string[] {
  const per: Record<string, string> = { night: " per night", person_night: " per person per night", person: " per person", stay: "" };
  return (fees ?? []).map((f) => f.amount != null ? `${f.name}: ${f.currency ?? ""} ${f.amount.toFixed(2)}${per[f.per ?? "stay"]}`.replace(/\s+/g, " ").trim() : `${f.name}: ${f.hotelText ?? t.meals.feeNoAmount}`);
}
