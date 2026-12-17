/** These endpoints authenticate credentials or signed grants themselves. */
export function esApiDesktopSinCookie(pathname: string): boolean {
  return pathname === "/api/desktop/login" || pathname === "/api/desktop/health" || pathname === "/api/desktop/self-service" || pathname === "/api/desktop/support" || pathname === "/api/sync" || pathname === "/api/sync/pull";
}
