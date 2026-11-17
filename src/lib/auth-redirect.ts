/** Accept only local protected destinations, including when next comes from a query string. */
export function getPostAuthPath(next: string | undefined, role: string) {
  const fallback = role === "ADMIN" ? "/admin" : "/learn";
  if (!next) return fallback;
  try {
    const base = "https://reflex.local";
    const destination = new URL(next, base);
    if (destination.origin !== base || !/^\/(learn|admin)(\/|$)/.test(destination.pathname)) return fallback;
    return destination.pathname + destination.search + destination.hash;
  } catch {
    return fallback;
  }
}
