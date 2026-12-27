import {
  LayoutDashboard,
  Compass,
  CalendarCheck,
  Calendar,
  MessageSquare,
  Heart,
  Settings,
  Scissors,
  Users,
  Clock,
  Star,
  Image as ImageIcon,
  Building2,
  Armchair,
  BarChart2,
  Wallet,
  LucideIcon,
} from "lucide-react";
import { ACCOUNT_TYPE_LABELS, AccountType } from "@/utils/accountHome";

export type RoleType = "customer" | "business" | "professional";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export const ROLE_BADGE_COLORS: Record<RoleType, string> = {
  customer: "bg-[#D99722]/15 text-[#D99722] border-[#D99722]/30",
  business: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  professional: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
};

export const getAccountLabel = (accountType: AccountType | null, isDeskStaff: boolean) =>
  isDeskStaff ? "Salon Team" : accountType ? ACCOUNT_TYPE_LABELS[accountType] : "";

const CUSTOMER_NAV: NavItem[] = [
  { title: "Dashboard", href: "/customer/overview", icon: LayoutDashboard },
  { title: "Find Services", href: "/services", icon: Compass },
  { title: "My Bookings", href: "/customer/bookings", icon: CalendarCheck },
  { title: "Calendar", href: "/customer/calendar", icon: Calendar },
  { title: "Messages", href: "/customer/messages", icon: MessageSquare },
  { title: "Favorites", href: "/customer/favorites", icon: Heart },
  { title: "Reviews", href: "/customer/reviews", icon: Star },
  { title: "Settings", href: "/customer/settings", icon: Settings },
];

interface NavAccount {
  accountType: AccountType | null;
  isDeskStaff: boolean;
  /** Personally performs services (always true for professionals, optional for salon owners). */
  providesServices: boolean;
}

/** Every link must point to a real page. Items an account cannot use are left out. */
export const getNavItems = (role: RoleType, account: NavAccount): NavItem[] => {
  if (role === "customer") return CUSTOMER_NAV;

  const base = `/${role}`;
  const personalItems: NavItem[] = [
    { title: "My Services", href: `${base}/services`, icon: Scissors },
    { title: "Availability", href: `${base}/availability`, icon: Clock },
    { title: "Portfolio", href: `${base}/portfolio`, icon: ImageIcon },
  ];

  if (role === "business") {
    const isOwner = !account.isDeskStaff;
    return [
      { title: "Dashboard", href: "/business/dashboard", icon: LayoutDashboard },
      { title: "Bookings", href: "/business/bookings", icon: CalendarCheck },
      { title: "Calendar", href: "/business/calendar", icon: Calendar },
      { title: "Clients", href: "/business/clients", icon: Users },
      { title: "Messages", href: "/business/messages", icon: MessageSquare },
      ...(isOwner ? [{ title: "Salon Profile", href: "/business/business-profile", icon: Building2 }] : []),
      { title: "Workspaces", href: "/business/chairs-space", icon: Armchair },
      { title: "Workspace Rentals", href: "/business/workspace", icon: CalendarCheck },
      ...(isOwner ? [{ title: "Team & Staff", href: "/business/staff", icon: Users }] : []),
      ...(account.providesServices ? personalItems : []),
      { title: "Reviews", href: "/business/reviews", icon: Star },
      ...(isOwner
        ? [
            { title: "Earnings", href: "/business/earnings", icon: Wallet },
            { title: "Analytics", href: "/business/analytics", icon: BarChart2 },
          ]
        : []),
      { title: "Settings", href: "/business/settings", icon: Settings },
    ];
  }

  // Salon professionals work from their salon: the salon sets their hours and workspace.
  const isIndependent = account.accountType !== "salon_professional";
  return [
    { title: "Dashboard", href: "/professional/dashboard", icon: LayoutDashboard },
    { title: "Bookings", href: "/professional/service-bookings", icon: CalendarCheck },
    { title: "Calendar", href: "/professional/calendar", icon: Calendar },
    { title: "My Customers", href: "/professional/my-customers", icon: Users },
    { title: "Messages", href: "/professional/messages", icon: MessageSquare },
    ...personalItems.filter((item) => isIndependent || item.title !== "Availability"),
    ...(isIndependent ? [{ title: "Find Workspace", href: "/professional/workspace", icon: Armchair }] : []),
    { title: "Reviews", href: "/professional/reviews", icon: Star },
    { title: "Earnings", href: "/professional/earnings", icon: Wallet },
    { title: "Settings", href: "/professional/settings", icon: Settings },
  ];
};
