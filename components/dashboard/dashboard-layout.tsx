"use client";

import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import DashboardSidebar from "./sidebar";
import DashboardHeader from "./header";
import { getAccountLabel, getNavItems, RoleType } from "./nav-config";
import { useDashboardAccount } from "./useDashboardAccount";
import { hydrate } from "@/features/auth/authSlice";
import { getUser, getToken, getRefreshToken, saveUser } from "@/utils/storage";
import { mapPathToSiteRole } from "@/utils/accountHome";

interface DashboardLayoutProps {
  role: RoleType;
  children: React.ReactNode;
}

export default function DashboardLayout({
  role,
  children,
}: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // The account comes from browser storage, so the server cannot render its menu.
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state: { auth?: { token?: string | null; user?: any } }) => state.auth?.user);

  // Eagerly restore auth state from localStorage on client mount if state is empty
  useEffect(() => {
    if (!user && typeof window !== "undefined") {
      const savedUser = getUser();
      const savedToken = getToken();
      if (savedUser || savedToken) {
        dispatch(
          hydrate({
            token: savedToken,
            refreshToken: getRefreshToken(),
            user: savedUser,
          })
        );
      }
    }
  }, [user, dispatch]);

  const { token, account, accountType, siteRole, isDeskStaff, providesServices } = useDashboardAccount();

  // Keep the stored user in step with the profile: the menu, middleware cookie and login all read it.
  const accountKey = account
    ? [account._id, account.firstName, account.lastName, account.image, account.accountType, account.isSalonOwner].join("|")
    : "";
  useEffect(() => {
    if (!token || !account) return;
    localStorage.setItem("userDisplayName", `${account.firstName || ""} ${account.lastName || ""}`.trim());
    // Not setUser: that clears the API cache, which would drop the requests this page has just started.
    saveUser(account);
    dispatch(hydrate({ token, refreshToken: getRefreshToken(), user: account }));
    // accountKey covers every field that matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, accountKey, dispatch]);

  // Same rule as middleware: each account lives in one area.
  useEffect(() => {
    if (!siteRole || siteRole === role) return;
    saveUser(account);
    router.replace(mapPathToSiteRole(`${window.location.pathname}${window.location.search}`, siteRole));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteRole, role, router]);

  const navItems = isMounted ? getNavItems(role, { accountType, isDeskStaff, providesServices }) : [];

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Sidebar Navigation */}
      <DashboardSidebar
        navItems={navItems}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Wrapper (offsetted by sidebar width on desktop) */}
      <div className="flex flex-col flex-1 lg:pl-64 min-h-screen">
        {/* Header Topbar */}
        <DashboardHeader
          role={role}
          accountLabel={isMounted ? getAccountLabel(accountType, isDeskStaff) : ""}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
