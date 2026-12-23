"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { LogOut, X, Loader2, ArrowLeftRight } from "lucide-react";
import { NavItem, RoleType } from "./nav-config";
import Image from "next/image";
import ThemeToggle from "@/components/shared/theme-toggle";
import { Combobox } from "@/components/ui/combobox";
import { useGetAllChatsQuery } from "@/features/chat/chatApi";
import { useGetMyAppointmentQuery } from "@/features/appointment/appointmentApi";
import { removeStorage } from "@/utils/storage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const languageOptions = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
];

interface DashboardSidebarProps {
  role: RoleType;
  navItems: NavItem[];
  isOpen: boolean;
  onClose: () => void;
  isSalonOwner?: boolean;
}

export default function DashboardSidebar({
  role,
  navItems,
  isOpen,
  onClose,
  isSalonOwner = false,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [currentLangCode, setCurrentLangCode] = useState(() => {
    if (typeof document !== "undefined") {
      const match = document.cookie.match(/googtrans=\/en\/([a-z]{2})/);
      if (match && match[1]) {
        return match[1];
      }
    }
    return "en";
  });

  const changeLanguage = (code: string) => {
    if (typeof window !== "undefined" && (window as any).__applyTranslate) {
      (window as any).__applyTranslate(code);
      setCurrentLangCode(code);
    }
  };



  const user = useSelector((state: { auth?: { token?: string | null; user?: any } }) => state.auth?.user);

  const { data: chatsResponse } = useGetAllChatsQuery(undefined, { skip: !user });
  const { data: appointmentsResponse } = useGetMyAppointmentQuery(undefined, { skip: !user });

  const chatsCount = Array.isArray(chatsResponse?.data)
    ? chatsResponse.data.length
    : (chatsResponse?.pagination?.total ?? (Array.isArray(chatsResponse) ? chatsResponse.length : undefined));

  const bookingsCount = Array.isArray(appointmentsResponse?.data)
    ? appointmentsResponse.data.length
    : (appointmentsResponse?.pagination?.total ?? (Array.isArray(appointmentsResponse) ? appointmentsResponse.length : undefined));

  const handleLogout = () => {
    setIsLoggingOut(true);
    removeStorage();
    window.location.replace("/login?logout=true");
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 max-w-[85vw] lg:max-w-none bg-[#161618] text-white ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 transition-transform duration-300 ease-in-out lg:transition-none`}
      >
        {/* Header / Brand Logo */}
        <div className="relative flex items-center justify-center h-16 sm:h-20 px-6 border-b border-white/10 shrink-0">
          <Link href="/" className="flex items-center justify-center group py-1">
            {/* Light Mode Logo */}
            <Image
              src="/icons/Light_Mode.png"
              width={240}
              height={190}
              alt="The Cloud Salon"
              className="h-12 sm:h-16 w-auto object-contain block dark:hidden group-hover:scale-105 transition-transform duration-200"
              priority
            />
            {/* Dark Mode Logo */}
            <Image
              src="/icons/Dark_Mode.png"
              width={240}
              height={190}
              alt="The Cloud Salon"
              className="h-12 sm:h-16 w-auto object-contain hidden dark:block group-hover:scale-105 transition-transform duration-200"
              priority
            />
          </Link>

          {/* Close button for Mobile */}
          <button
            onClick={onClose}
            className="absolute right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 lg:hidden transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 py-6 space-y-1.5 overflow-y-auto">
          {navItems
            .filter((item) => {
              const userRoles: string[] = Array.isArray(user?.roles) && user.roles.length
                ? user.roles
                : user?.role
                  ? [user.role]
                  : [];
              const isRestrictedStaff =
                !isSalonOwner &&
                !userRoles.includes("salon_owner") &&
                (userRoles.includes("salon_manager") ||
                  userRoles.includes("receptionist"));
              if (
                isRestrictedStaff &&
                (item.href.includes("/analytics") || item.href.includes("/earnings"))
              ) {
                return false;
              }
              return true;
            })
            .map((item) => {
            const Icon = item.icon;
            // Check active state
            const isActive =
              pathname === item.href ||
              (item.href !== "/customer/dashboard" &&
                item.href !== "/business/dashboard" &&
                item.href !== "/professional/dashboard" &&
                pathname.startsWith(item.href));

            let displayBadge = item.badge;
            if (item.href.includes("/messages")) {
              displayBadge = chatsCount;
            } else if (item.href.includes("/bookings")) {
              displayBadge = bookingsCount;
            }

            return (
              <Link
                key={item.title}
                href={item.href}
                onClick={onClose}
                className={`flex items-center justify-between px-4 py-3 text-base font-medium  transition-all duration-200 ${isActive
                  ? "bg-[#D99722] text-white  font-medium"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 transition-colors ${isActive ? "text-white" : "text-gray-400 group-hover:text-white"
                      }`}
                  />
                  <span>{item.title}</span>
                </div>

                {/* Optional Badge */}
                {Boolean(displayBadge && Number(displayBadge) > 0) && (
                  <span
                    className={`px-2 py-0.5 text-xs font-bold rounded-full ${isActive
                      ? "bg-white text-[#D99722]"
                      : "bg-white/10 text-gray-300"
                      }`}
                  >
                    {displayBadge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Mobile Preferences Section: Theme Toggle & Language Switcher */}
        <div className="p-4 border-t border-white/10 lg:hidden space-y-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Preferences
          </p>
          <div className="space-y-2">
            {/* Row 1: Theme */}
            <div className="flex items-center justify-between bg-white/5 px-3 py-2 rounded-xl border border-white/10">
              <span className="text-xs text-gray-300 font-medium">Theme</span>
              <ThemeToggle className="h-8 w-8 rounded-lg border-white/20 bg-white/10 hover:bg-white/20 text-white" />
            </div>

            {/* Row 2: Language */}
            <div className="flex items-center justify-between bg-white/5 px-3 py-2 rounded-xl border border-white/10">
              <span className="text-xs text-gray-300 font-medium">Language</span>
              <Combobox
                options={languageOptions}
                value={currentLangCode}
                onChange={changeLanguage}
                triggerClassName="h-8 px-2.5 w-[115px] rounded-lg border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white shadow-2xs notranslate shrink-0"
                contentClassName="notranslate"
                labelClassName="text-xs font-semibold notranslate"
                align="end"
                noTranslate
              />
            </div>
          </div>
        </div>

        {/* Role / Work-Mode Switcher (Salon Owner <-> Professional) */}
        {(() => {
          const userRoles: string[] =
            Array.isArray(user?.roles) && user.roles.length
              ? user.roles
              : user?.role
                ? [user.role]
                : [];
          const hasBusinessAccess =
            isSalonOwner ||
            role === "business" ||
            userRoles.includes("salon_owner") ||
            userRoles.includes("business");

          if (!hasBusinessAccess) return null;

          return (
            <div className="px-4 py-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push(
                    role === "business"
                      ? "/professional/dashboard"
                      : "/business/dashboard",
                  );
                }}
                className="flex items-center justify-between w-full px-3 py-2.5 rounded-sm bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-gray-200 transition-colors cursor-pointer"
              >
                <span>
                  {role === "business"
                    ? "Switch to Professional"
                    : "Switch to Salon Owner"}
                </span>
                <ArrowLeftRight className="w-4 h-4 text-[#D99722]" />
              </button>
            </div>
          );
        })()}

        {/* Logout Footer Section */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center justify-center gap-2.5 w-full py-3 px-4 rounded-sm bg-[#E54D42] text-white font-medium text-sm hover:bg-[#D43B30] active:scale-[0.98] transition-all duration-200 shadow-md shadow-[#E54D42]/20 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      <Dialog
        open={showLogoutConfirm}
        onOpenChange={(open) => {
          if (!isLoggingOut) setShowLogoutConfirm(open);
        }}
      >
        <DialogContent className="sm:max-w-md bg-popover border border-border text-popover-foreground p-6 rounded-xl">
          <DialogHeader className="space-y-2 text-left">
            <DialogTitle className="font-bold text-xl text-foreground">
              Confirm Logout
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Are you sure you want to log out of your account? You will need to log in again to access your dashboard.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => setShowLogoutConfirm(false)}
              className="px-4 py-2.5 rounded-lg border border-border text-foreground hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E54D42] hover:bg-[#D43B30] disabled:opacity-75 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer shadow-sm shadow-[#E54D42]/20"
            >
              {isLoggingOut ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Logging out...</span>
                </>
              ) : (
                <span>Log out</span>
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
