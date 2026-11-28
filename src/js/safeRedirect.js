// Where to send someone after logging in. Only paths on this site are
// allowed, so a crafted ?redirect= can't send people to another domain.
export function safeRedirect(value, fallback = "/profil") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/logg_inn")) return fallback;
  return value;
}
