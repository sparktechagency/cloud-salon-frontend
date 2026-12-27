import { setCredentials } from "@/features/auth/authSlice";
import { onboardingApi } from "@/features/onboarding/onboardingApi";
import { getUser, saveRefreshToken, saveToken, saveUser } from "./storage";
import {
  getHomePath,
  isSalonDeskStaff,
  mapPathToSiteRole,
  resolveSiteRole,
  safeRedirect,
} from "./accountHome";

type AnyDispatch = (action: any) => any;

/**
 * Stores the tokens/user returned by login, verify-email, accept-invite and invitation responses
 * in every place the site reads them from (memory, localStorage, cookies, Redux).
 */
export async function startSession(
  dispatch: AnyDispatch,
  authData: Record<string, any>,
  extraUser: Record<string, any> = {},
) {
  const { accessToken, refreshToken, staff: _staff, ...account } = authData || {};
  const user = { ...account, ...extraUser };
  if (!accessToken) return user;

  saveToken(accessToken);
  if (refreshToken) saveRefreshToken(refreshToken);
  saveUser(user);
  dispatch(setCredentials({ token: accessToken, refreshToken: refreshToken || null, user }));

  try {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        token: accessToken,
        refreshToken: refreshToken || null,
        role: resolveSiteRole(user) || "customer",
        user,
      }),
    });
  } catch {
    // Client storage already holds the session.
  }
  return user;
}

const skipKey = (userId?: string) => `salon-onboarding-skipped:${userId || "me"}`;

/** Customers may skip personalisation; remember it so they are not asked at every login. */
export const markOnboardingSkipped = (userId?: string) => {
  try {
    localStorage.setItem(skipKey(userId), "1");
  } catch {}
};

export const isOnboardingSkipped = (userId?: string) => {
  try {
    return localStorage.getItem(skipKey(userId)) === "1";
  } catch {
    return false;
  }
};

/** Where to go right after login / verification / accepting an invitation. */
export async function resolvePostAuthPath(
  dispatch: AnyDispatch,
  user: Record<string, any> | null,
  redirect?: string | null,
): Promise<string> {
  const account = user || getUser();
  const siteRole = resolveSiteRole(account) || "customer";

  const target = safeRedirect(redirect);
  if (target) return mapPathToSiteRole(target, siteRole);

  const home = getHomePath(account);
  if (isSalonDeskStaff(account)) return home;
  if (siteRole === "customer" && isOnboardingSkipped(account?._id)) return home;

  try {
    const res = await dispatch(
      onboardingApi.endpoints.getMyOnboarding.initiate(undefined, { forceRefetch: true }),
    ).unwrap();
    if (res?.data?.isComplete === false) return "/onboarding";
  } catch {
    // Onboarding status is a convenience; never block sign-in on it.
  }
  return home;
}
