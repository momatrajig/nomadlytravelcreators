/**
 * Every guest and creator facing line the growth features show, in one place (Nomadly content design standard v1.1):
 * sentence case, no period on short labels, contractions where natural, verb and object on buttons, digits for numbers,
 * familiar travel words (Check-in, Guests, Free cancellation, Book now), money words kept exact.
 * Merge into lib/i18n (en, then cs) when wiring; keep the keys.
 */
const usd = (n: number) => `$${(Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Feature names guests see. Plain words stay for money (Pay $0 today, Free cancellation). */
export const NAMES = {
  drop: "Fox drop",            // flash deal, 72 h
  dropTimer: (h: number) => `Fox drop, ends in ${h} h`,
  den: "The Den",              // free members club
  denDeal: "Den deal",         // deal of the week, members only, new every Friday
  denDealNext: "Next Den deal on Friday",
  watch: "Fox watch",          // price alerts on a stay or a search
  finds: "Fox finds",          // alternatives on the hotel page
  inSeason: "In season now",   // monthly collections row
  goFor: "Go for",             // trips by reason tab: "Go for the food"
  goForReason: (r: string) => `Go for the ${r.toLowerCase()}`,
  splitIt: "Split it",         // per person view toggle
  nearYou: "Near you",
  pickedForYou: "Picked for you", // what Fox Match is called on screen
} as const;

export const COPY = {
  // prices and savings (2b, 6 cards)
  youSave: (v: number) => `You save ${usd(v)}`,
  // never name another site to guests; the source stays in our data for audits
  otaPrice: (price: number, hours: number) => `${usd(price)} on other sites, checked ${hours} ${hours === 1 ? "hour" : "hours"} ago`,
  lessThanOthers: (v: number) => `${usd(v)} less than other sites`,
  lowest30: (v: number) => `Lowest price in the last 30 days: ${usd(v)}`,
  memberPrice: "Members save more",
  memberCta: "Sign in free",
  perPerson: (v: number, guests: number) => `${usd(v)} per person, ${guests} guests`,
  perAdult: (v: number, adults: number, kids: number) => `${usd(v)} per adult, ${adults} adults and ${kids} ${kids === 1 ? "child" : "children"}`,
  groupBox: "Best for your group",
  groupOption: (rooms: number, pp: number) => `${rooms} ${rooms === 1 ? "room" : "rooms"}, ${usd(pp)} per person`,
  dealNudge: (day: string, save: number) => `Arrive ${day} and save ${usd(save)}`,
  longStay: "Long stay: 5% off",
  bookEarly: "Book early: 5% off",

  // cancellation and pay later (6g)
  freeCancelUntil: (date: string, time: string, tz: string) => `Free cancellation until ${date}, ${time} (${tz})`,
  payLaterOption: "Pay $0 today",
  payLaterHelp: (chargeDate: string, cancelDate: string) => `We'll charge your card on ${chargeDate}. Cancel free until ${cancelDate}.`,
  payLaterCardFailed: "We couldn't charge your card",
  payLaterCardFailedHelp: (date: string) => `Update your card by ${date} to keep this booking.`,
  updateCard: "Update card",
  payLaterCanceled: "Booking canceled",
  payLaterCanceledHelp: "Your payment didn't go through, so we canceled this booking. You weren't charged.",

  // hotel fees and meals (6e)
  dueToday: "Due today",
  dueAtHotel: "Due at the hotel",
  noHotelFees: "No hotel fees listed",
  cityTaxMaybe: "Any city tax is paid at the hotel",
  feeAmountByHotel: "Amount set by hotel",
  depositRefundable: (v: string) => `Refundable deposit: ${v}`,
  taxesIncluded: "Taxes included",
  mealsUnknown: "Meals not confirmed",
  seeRoomDetails: "See room details",
  hotelSays: (s: string) => `Hotel says: "${s}"`,
  hotelDescription: (s: string) => `Hotel's description: ${s}`,
  askHotel: "Ask the hotel",
  aiPlain: "All inclusive: meals and drinks. The hotel sets which drinks and bar hours.",

  // pets (6g)
  petsAllowed: "Pets allowed",
  petsOnRequest: "Pets on request",
  petPending: "Pet approval pending",
  petPendingHelp: "The hotel replies within 24 hours. If it says no, cancel for free.",
  petPolicyUnknown: "Pet policy: ask the hotel",

  // alternatives (6h)
  alternativesTitle: "Fox finds",
  alternativesHelp: "Cheaper, better rated or closer, picked for this trip",
  altCheaper: (save: number, min: number) => `${usd(save)} cheaper, ${min} min away`,
  altBetterRated: (score: number, diff: number) => `Rated ${score.toFixed(1)}, ${diff <= 0 ? `${usd(-diff)} less` : `${usd(diff)} more`}`,
  altBreakfast: (diff: number) => `Breakfast included, ${diff <= 0 ? `${usd(-diff)} less` : `${usd(diff)} more`}`,
  altCloser: (min: number, place: string) => `${min} min walk to ${place}`,

  // price alerts (6g)
  watchPrice: "Fox watch this stay",
  stopWatching: "Stop watching",
  watchOn: "We'll tell you if the price drops",
  watchAlert: (hotel: string, price: number) => `Price drop: ${hotel} is now ${usd(price)} for your dates`,
  watchLimit: "You're watching 20 stays. Remove one to add another.",

  // after booking (6g)
  confirmationChanged: "Your hotel confirmation number changed. Your room, dates and price stay the same.",
  priceMatched: (v: number) => `We matched a lower price. ${usd(v)} is on its way back to your card.`,
  creditEarned: (v: number) => `You earned ${usd(v)} in Den credit`,
  creditUse: (v: number) => `Use ${usd(v)} credit`,
  creditExpires: (date: string) => `Expires ${date}`,
  priceChanged: "The price has changed. Review the new total before booking.",

  // badges (6)
  recommendedBy: (c: string) => `Recommended by ${c}`,
  sponsoredStay: (c: string) => `${c}'s stay was sponsored`,
  nomiPick: "Nomi pick",

  // filters (6g, 6i)
  filters: {
    pool: "Pool", spa: "Spa", gym: "Gym", parking: "Parking", airportShuttle: "Airport shuttle", reception24h: "24-hour front desk",
    petsAllowed: "Pets allowed", adultsOnly: "Adults only", accessible: "Wheelchair accessible", kidsClub: "Kids' club",
    familyRooms: "Family rooms", workDesk: "Desk in room", beachfront: "Beachfront", noAlcohol: "Alcohol free", halalFood: "Halal food",
    quiet: "Quiet", warm: (month: string) => `Warm and dry in ${month}`, directFlight: (from: string) => `Direct flight from ${from}`,
    easyVisa: "Easy visa", easyVisaHelp: "Visa free, on arrival or quick online approval for your passport",
    walkTo: (place: string) => `Walk to ${place}`, twin: "Twin beds", double: "Double bed",
  },

  // reasons and events (6i)
  reasons: { food: "Food", culture: "Culture", live_events: "Live events", fans_conventions: "Fan events", nature_wildlife: "Wildlife", islands_water: "Islands", snow_ice: "Snow", wine: "Wine" },
  access: { public: "Open to the public", badge_sellout: "Badges sell out", trade_only: "Industry only", invite_only: "Invite only" },
  officialBlock: "Hotels outside the official block",
} as const;
