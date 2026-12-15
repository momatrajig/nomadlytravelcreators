/**
 * 10. Price per person and group options. The total stays the biggest number; per person is the second line.
 * Per person = total ÷ adults the price was searched for, rounded down to the cent, so the shares never add up
 * to more than the total. Never divide by how many the room can sleep.
 * Groups of 5 or more: compare one big room with several rooms side by side and show the cheaper per person first.
 */
import { floor2, r2 } from "./constants";

export function perPerson(total: number, adults: number, children = 0): { value: number; line: string } | null {
  if (adults < 2) return null;
  const value = floor2(total / adults);
  const who = children ? `${adults} adults and ${children} ${children === 1 ? "child" : "children"} sharing` : `${adults} sharing`;
  return { value, line: `$${value.toFixed(2)} per ${children ? "adult" : "person"}, ${who}` };
}

export interface RoomOption { label: string; rooms: Array<{ price: number; sleeps: number }> }
export interface GroupChoice { label: string; total: number; perPerson: number; rooms: number }

/** Every option that fits the whole group, cheapest per person first. */
export function groupChoices(group: number, options: RoomOption[]): GroupChoice[] {
  return options
    .filter((o) => o.rooms.reduce((a, r) => a + r.sleeps, 0) >= group)
    .map((o) => { const total = r2(o.rooms.reduce((a, r) => a + r.price, 0)); return { label: o.label, total, perPerson: floor2(total / group), rooms: o.rooms.length }; })
    .sort((a, b) => a.perPerson - b.perPerson || a.rooms - b.rooms);
}

/** When to run the second search (several rooms) next to the first (one room for everyone). */
export const needsSplitSearch = (group: number) => group >= 5;
