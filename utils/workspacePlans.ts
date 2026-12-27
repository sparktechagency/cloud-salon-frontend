export type RentalPlan = "hourly" | "half_day" | "daily" | "weekly" | "monthly";

export interface PricedWorkspace {
  pricePerDayInUSD?: number;
  minBookingHours?: number;
  pricing?: {
    hourly?: number;
    halfDay?: number;
    daily?: number;
    weekly?: number;
    monthly?: number;
  };
}

export interface PlanOffer {
  plan: RentalPlan;
  label: string;
  /** Shown after the price, e.g. "$12 / hour". */
  unit: string;
  rate: number;
}

/** The server caps a session (half-day) rental at 6 hours. */
export const SESSION_MAX_HOURS = 6;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Plans this workspace can price. Same rules as the server: hourly needs its own rate, the
 * others fall back to the daily rate.
 */
export const getPlanOffers = (workspace?: PricedWorkspace | null): PlanOffer[] => {
  const pricing = workspace?.pricing || {};
  const daily = Number(pricing.daily ?? workspace?.pricePerDayInUSD) || 0;
  const offers: PlanOffer[] = [
    { plan: "hourly", label: "Hourly", unit: "hour", rate: Number(pricing.hourly) || 0 },
    { plan: "half_day", label: "Session", unit: "session", rate: Number(pricing.halfDay ?? daily * 0.5) || 0 },
    { plan: "daily", label: "Daily", unit: "day", rate: daily },
    { plan: "weekly", label: "Weekly", unit: "week", rate: Number(pricing.weekly ?? daily * 7) || 0 },
    { plan: "monthly", label: "Monthly", unit: "month", rate: Number(pricing.monthly ?? daily * 30) || 0 },
  ];
  return offers.filter((offer) => offer.rate > 0);
};

export interface RentalSelection {
  plan: RentalPlan;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm, hourly and session only
  endTime: string;
  count: number; // days, weeks or months
}

const isTimed = (plan: RentalPlan) => plan === "hourly" || plan === "half_day";

/** Salon times are stored as UTC wall-clock times across the platform, so "09:00" is sent as 09:00Z. */
export const getRentalPeriod = ({ plan, date, startTime, endTime, count }: RentalSelection) => {
  if (isTimed(plan)) {
    return { start: new Date(`${date}T${startTime}:00.000Z`), end: new Date(`${date}T${endTime}:00.000Z`) };
  }
  const days = count * (plan === "weekly" ? 7 : plan === "monthly" ? 30 : 1);
  const start = new Date(`${date}T09:00:00.000Z`);
  const lastDay = new Date(start.getTime() + (days - 1) * DAY_MS).toISOString().slice(0, 10);
  return { start, end: new Date(`${lastDay}T18:00:00.000Z`) };
};

/** Problem with the selection in plain words, or "" when it can be booked. */
export const validateRental = (selection: RentalSelection, minBookingHours = 2): string => {
  const { start, end } = getRentalPeriod(selection);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return "Choose a date and time";
  if (start.getTime() <= Date.now()) return "Choose a start in the future";
  if (isTimed(selection.plan)) {
    const hours = (end.getTime() - start.getTime()) / 3_600_000;
    if (hours <= 0) return "The end time must be after the start time";
    if (selection.plan === "hourly" && hours < minBookingHours) {
      return `This workspace is rented for at least ${minBookingHours} hours`;
    }
    if (selection.plan === "half_day" && hours > SESSION_MAX_HOURS) {
      return `A session covers up to ${SESSION_MAX_HOURS} hours. Choose the daily plan for longer`;
    }
  }
  return "";
};

/** Rounded the same way as the server. */
export const getRentalPrice = (offer: PlanOffer, selection: RentalSelection, feePercentage: number) => {
  const { start, end } = getRentalPeriod(selection);
  const units =
    offer.plan === "hourly"
      ? Math.max(0, (end.getTime() - start.getTime()) / 3_600_000)
      : offer.plan === "half_day"
        ? 1
        : selection.count;
  const subtotal = Number((offer.rate * units).toFixed(2));
  const fee = Number((subtotal * (feePercentage / 100)).toFixed(2));
  return { units, subtotal, fee, total: Number((subtotal + fee).toFixed(2)) };
};
