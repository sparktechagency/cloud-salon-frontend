/**
 * Single source of truth for "which area of the site does this account belong to".
 * Pure functions only: this file is imported by middleware (edge), route handlers and the client.
 *
 *   accountType                 cookie role     home
 *   customer                    customer        /customer/overview
 *   independent_professional    professional    /professional/dashboard
 *   salon_professional          professional    /professional/dashboard
 *   salon_owner                 business        /business/dashboard
 *   (manager / receptionist)    business        /business/dashboard
 */
export type AccountType =
  | "customer"
  | "independent_professional"
  | "salon_professional"
  | "salon_owner";

export type SiteRole = "customer" | "professional" | "business";

export interface AccountLike {
  accountType?: string | null;
  role?: string | null;
  roles?: string[] | null;
  isSalonOwner?: boolean | null;
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  customer: "Customer",
  independent_professional: "Independent Professional",
  salon_professional: "Salon Professional",
  salon_owner: "Salon Owner",
};

const norm = (value?: string | null) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");

/** Accepts contract account types plus the legacy ?role= values. */
export const normalizeAccountType = (value?: string | null): AccountType | null => {
  switch (norm(value)) {
    case "customer":
    case "user":
      return "customer";
    case "independent_professional":
    case "independent":
    case "professional":
    case "pro":
      return "independent_professional";
    case "salon_professional":
    case "salon_employee":
    case "salon_affiliated":
    case "staff":
      return "salon_professional";
    case "salon_owner":
    case "salonowner":
    case "business":
    case "owner":
      return "salon_owner";
    default:
      return null;
  }
};

const rolesOf = (user?: AccountLike | null) =>
  [user?.role, ...(Array.isArray(user?.roles) ? user.roles : [])].map(norm).filter(Boolean);

/** Managers and receptionists run the salon desk; they never provide personal services. */
export const isSalonDeskStaff = (user?: AccountLike | null) => {
  if (!user || resolveOwner(user)) return false;
  const roles = rolesOf(user);
  return roles.includes("salon_manager") || roles.includes("receptionist");
};

const resolveOwner = (user: AccountLike) =>
  user.isSalonOwner === true ||
  normalizeAccountType(user.accountType) === "salon_owner" ||
  rolesOf(user).some((r) => r === "salon_owner" || r === "business");

export const resolveAccountType = (user?: AccountLike | null): AccountType | null => {
  if (!user) return null;
  if (resolveOwner(user)) return "salon_owner";
  const explicit = normalizeAccountType(user.accountType);
  if (explicit) return explicit;
  const roles = rolesOf(user);
  if (roles.includes("salon_employee")) return "salon_professional";
  if (roles.includes("salon_manager") || roles.includes("receptionist")) return "salon_professional";
  return normalizeAccountType(user.role);
};

export const resolveSiteRole = (user?: AccountLike | null): SiteRole | null => {
  const accountType = resolveAccountType(user);
  if (!accountType) return null;
  if (accountType === "salon_owner" || isSalonDeskStaff(user)) return "business";
  return accountType === "customer" ? "customer" : "professional";
};

export const SITE_ROLE_HOME: Record<SiteRole, string> = {
  customer: "/customer/overview",
  professional: "/professional/dashboard",
  business: "/business/dashboard",
};

export const getHomePath = (user?: AccountLike | null) =>
  SITE_ROLE_HOME[resolveSiteRole(user) || "customer"];

export const getSettingsPath = (user?: AccountLike | null) =>
  `/${resolveSiteRole(user) || "customer"}/settings`;

export const getAreaOfPath = (pathname: string): SiteRole | null => {
  const first = pathname.split(/[/?#]/)[1];
  return first === "customer" || first === "professional" || first === "business" ? first : null;
};

// Pages that exist in both provider areas but under another name.
const PROFESSIONAL_TO_BUSINESS: Record<string, string> = {
  dashboard: "dashboard",
  "business-profile": "business-profile",
  business: "business-profile",
  "create-business": "business-profile",
  workspaces: "chairs-space",
  booking: "workspace",
  workspace: "workspace",
  "chair-rental": "workspace",
  "my-chair-rentals": "workspace",
  "service-bookings": "bookings",
  appointments: "bookings",
  calendar: "calendar",
  schedule: "calendar",
  messages: "messages",
  notifications: "notifications",
  services: "services",
  availability: "availability",
  portfolio: "portfolio",
  reviews: "reviews",
  settings: "settings",
  "my-customers": "clients",
  clients: "clients",
  earnings: "analytics",
};

const BUSINESS_TO_PROFESSIONAL: Record<string, string> = {
  bookings: "service-bookings",
  appointments: "service-bookings",
  calendar: "calendar",
  messages: "messages",
  notifications: "notifications",
  services: "services",
  availability: "availability",
  portfolio: "portfolio",
  reviews: "reviews",
  settings: "settings",
  clients: "my-customers",
};

/** Same page in the account's own area, or its home when there is no equivalent. */
export const mapPathToSiteRole = (path: string, target: SiteRole): string => {
  const area = getAreaOfPath(path);
  if (!area || area === target) return path;
  const [pathname, query = ""] = path.split("?");
  const page = pathname.split("/")[2] || "";
  const table =
    area === "professional" && target === "business"
      ? PROFESSIONAL_TO_BUSINESS
      : area === "business" && target === "professional"
        ? BUSINESS_TO_PROFESSIONAL
        : null;
  const mapped = table?.[page];
  if (!mapped) return SITE_ROLE_HOME[target];
  return `/${target}/${mapped}${query ? `?${query}` : ""}`;
};

/** Only same-site paths, and never back to an auth screen. */
export const safeRedirect = (value?: string | null): string | null => {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  if (/^\/(login|register|verify-email|verify-otp|forgot-password|reset-password)(\/|\?|#|$)/.test(value)) {
    return null;
  }
  return value;
};
