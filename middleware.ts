import { NextRequest, NextResponse } from 'next/server';
import { getAreaOfPath, mapPathToSiteRole, resolveSiteRole, safeRedirect, SITE_ROLE_HOME } from './utils/accountHome';

const decodeJwt = (token: string) => {
  try {
    let raw = token.startsWith('Bearer ') ? token.slice(7) : token;
    raw = decodeURIComponent(raw).replace(/^"+|"+$/g, '').trim();
    if (raw.startsWith('Bearer ')) raw = raw.slice(7).trim();
    const parts = raw.split('.');
    if (parts.length < 2) return null;
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    const jsonStr =
      typeof atob === 'function'
        ? atob(base64)
        : typeof Buffer !== 'undefined'
        ? Buffer.from(base64, 'base64').toString('utf-8')
        : null;
    if (!jsonStr) return null;
    return JSON.parse(jsonStr) as { role?: string; exp?: number; [key: string]: unknown };
  } catch {
    return null;
  }
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Identify prefetch requests (never perform destructive actions like logout on prefetch!)
  const isPrefetch =
    request.headers.get('purpose') === 'prefetch' ||
    request.headers.get('x-purpose') === 'prefetch' ||
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('sec-purpose') === 'prefetch';

  const tokenCookie =
    request.cookies.get('salon-token')?.value ||
    request.cookies.get('realState-token')?.value;
  let roleCookie =
    request.cookies.get('salon-role')?.value ||
    request.cookies.get('realState-role')?.value;

  // Verify token validity
  let isValidSession = false;
  if (tokenCookie && typeof tokenCookie === 'string' && tokenCookie.trim().length > 0) {
    const payload = decodeJwt(tokenCookie);
    // 60-second grace window to absorb slight clock skews
    if (payload?.exp && payload.exp * 1000 + 60000 <= Date.now()) {
      isValidSession = false;
    } else {
      isValidSession = true;
      if (!roleCookie && payload?.role) {
        roleCookie = String(payload.role).toLowerCase().trim();
      }
    }
  }

  // Legacy cookies may still hold raw backend roles; resolve them to the site area.
  const siteRole = resolveSiteRole({ role: roleCookie }) || 'customer';

  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/register');
  const area = getAreaOfPath(pathname);
  const isProtectedRoute = area !== null;

  // 1. If user is accessing auth routes (login / register)
  if (isAuthRoute) {
    const isLogout = request.nextUrl.searchParams.get('logout') === 'true';

    // Only clear cookies if it's an explicit navigation to logout, NEVER on prefetch
    if (isLogout && !isPrefetch) {
      const response = NextResponse.next();
      const cookieNames = [
        'salon-token',
        'salon-role',
        'salon-refresh-token',
        'salon-user',
        'realState-token',
        'realState-role',
        'realState-refresh-token',
      ];
      cookieNames.forEach((name) => {
        response.cookies.delete(name);
        response.cookies.set(name, '', { maxAge: 0, path: '/' });
      });
      return response;
    }

    // If session is already valid and user is not explicitly logging out, redirect to target or dashboard
    if (isValidSession && !isLogout) {
      const redirectParam = safeRedirect(
        request.nextUrl.searchParams.get('redirect') ||
          request.nextUrl.searchParams.get('callbackUrl')
      );
      const target = redirectParam
        ? mapPathToSiteRole(redirectParam, siteRole)
        : SITE_ROLE_HOME[siteRole];
      return NextResponse.redirect(new URL(target, request.url));
    }
  }

  // 2. If user is NOT logged in and tries to access any protected route -> Redirect to /login
  if (isProtectedRoute && !isValidSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Every account lives in exactly one area; send it to the same page in its own area.
  if (isValidSession && area && area !== siteRole) {
    const target = mapPathToSiteRole(`${pathname}${request.nextUrl.search}`, siteRole);
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/customer/:path*',
    '/professional/:path*',
    '/business/:path*',
    '/login',
    '/register',
  ],
};
