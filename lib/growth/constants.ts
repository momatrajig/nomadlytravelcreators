/** Every number the growth features use. Change here only. */
export const G = {
  // cancellation safety (applies to every feature)
  GUEST_FREE_CANCEL_BUFFER_H: 48,      // the guest's free cancellation ends this long before eBooking's
  AUTO_CANCEL_BUFFER_H: 36,            // our own automatic cancels never run later than this before eBooking's deadline
  UNKNOWN_TZ_SHIFT_H: 14,              // an eBooking date without a time zone is treated as the earliest zone on earth (UTC+14)

  // 1. pay later
  PAY_LATER_MIN_DAYS: 7,               // eBooking's free cancellation must be at least 7 days away
  PAY_LATER_CHARGE_BEFORE_H: [96, 72, 48] as const, // card charge attempts, hours before eBooking's deadline
  PAY_LATER_MAX_EXPOSURE: 0.3,         // unpaid pay later bookings stay under 30% of the eBooking credit available

  // 2. margin rebooking (silent)
  REBOOK_MIN_GAIN_ABS: 15,
  REBOOK_MIN_GAIN_PCT: 0.03,
  REBOOK_MAX_PER_BOOKING: 2,
  REBOOK_STOP_BEFORE_CHECKIN_H: 72,

  // 3. filters
  FILTER_MIN_COVERAGE: 0.8,            // a filter shows in a city only when 80% of its hotels have the fact

  // 4. packages
  PACKAGE_SHARE_OF_HOTEL_MARGIN: 0.5,  // up to half the hotel's margin above its floor becomes the package saving
  PACKAGES_EU: false,                  // off until insolvency protection for EU package sales is in place

  // 5. return credit
  CREDIT_RATE: 0.02,
  CREDIT_MAX_SHARE_OF_PROFIT: 0.25,
  CREDIT_EXPIRY_DAYS: 365,

  // 6. price alerts
  WATCH_MAX_PER_USER: 20,
  WATCH_MIN_DROP_PCT: 0.05,
  WATCH_COOLDOWN_H: 24,

  // 7. stay length deals (never stacked: the larger one applies)
  LONG_STAY_NIGHTS: 7,
  LONG_STAY_SAVE: 0.05,
  EARLY_BOOK_DAYS: 90,
  EARLY_BOOK_SAVE: 0.05,
} as const;

export const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;
export const floor2 = (x: number) => Math.floor(x * 100 + 1e-9) / 100;
export const ceil2 = (x: number) => Math.ceil(x * 100 - 1e-9) / 100;
const H = 3_600_000;
export const hoursBefore = (d: Date, h: number) => new Date(d.getTime() - h * H);
