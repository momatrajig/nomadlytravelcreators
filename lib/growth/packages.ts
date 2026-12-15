/**
 * 4. Hotel plus flight packages. The package shows one total; part of the hotel's margin above its floor becomes
 * the saving. Hotel price is never shown alone inside a package.
 * EU guests: a flight plus hotel sale is a package under the EU Package Travel Directive (insolvency protection,
 * organiser liability). PACKAGES_EU stays false until that protection is in place.
 */
import { G, r2 } from "./constants";

export interface PackageInput { hotelNormal: number; hotelFloor: number; flightSell: number; hotelRefundable: boolean; flightRefundable: boolean }
export interface PackageQuote { total: number; hotelPart: number; saving: number; refundable: boolean }

export function packageQuote(p: PackageInput): PackageQuote {
  const room = Math.max(0, p.hotelNormal - p.hotelFloor);
  const hotelPart = r2(Math.max(p.hotelFloor, p.hotelNormal - room * G.PACKAGE_SHARE_OF_HOTEL_MARGIN));
  return { total: r2(hotelPart + p.flightSell), hotelPart, saving: r2(p.hotelNormal - hotelPart), refundable: p.hotelRefundable && p.flightRefundable };
}

const EU_EEA = new Set(["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO"]);
/** Unknown country counts as EU: when in doubt, no package. */
export const packagesAllowed = (guestCountryIso: string | null) => G.PACKAGES_EU || (!!guestCountryIso && !EU_EEA.has(guestCountryIso.toUpperCase()));
