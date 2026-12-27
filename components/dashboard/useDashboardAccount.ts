"use client";

import { useSelector } from "react-redux";
import { useGetMyOnboardingQuery } from "@/features/onboarding/onboardingApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import { useGetMySalonQuery } from "@/features/salon/salonApi";
import { isSalonDeskStaff, resolveAccountType, resolveSiteRole } from "@/utils/accountHome";

/** Who is signed in and what they can do. One answer for the menu, header and dashboard. */
export function useDashboardAccount() {
  const { token, user } = useSelector(
    (state: { auth?: { token?: string | null; user?: any } }) => state.auth || {},
  );
  const { data: profileRes } = useGetMyProfileQuery(undefined, { skip: !token });
  const { data: onboardingRes, isError: isOnboardingError } = useGetMyOnboardingQuery(undefined, {
    skip: !token,
  });

  const profile = profileRes?.data;
  const account = profile ? { ...user, ...profile } : user || null;
  const accountType = resolveAccountType(account);
  const isSalonOwner = accountType === "salon_owner";

  // Only needed when the onboarding endpoint cannot tell.
  const { data: salonRes } = useGetMySalonQuery(undefined, {
    skip: !token || !isSalonOwner || !isOnboardingError,
  });
  const ownerProvidesServices =
    onboardingRes?.data?.capabilities?.ownerProvidesServices ?? salonRes?.data?.ownerProvidesServices;

  const isDeskStaff = isSalonDeskStaff(account);

  return {
    token,
    account,
    accountType,
    siteRole: resolveSiteRole(account),
    isSalonOwner,
    isDeskStaff,
    providesServices: isSalonOwner ? ownerProvidesServices === true : !isDeskStaff && accountType !== "customer",
    onboarding: onboardingRes?.data,
  };
}
