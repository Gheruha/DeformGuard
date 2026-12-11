export function safeReturnPath(value: string | null | undefined): string {
  if (typeof value !== "string" || !value) return "/dashboard";
  return /^\/(?:dashboard(?:\/recent)?|investigations(?:\/[a-f0-9-]{36})?|reports)$/.test(value) ? value : "/dashboard";
}

export function loginPath(next: string) {
  return `/login?next=${encodeURIComponent(safeReturnPath(next))}`;
}

export function registeredUser(user: { is_anonymous?: boolean; email_confirmed_at?: string | null } | null) {
  return !!user && user.is_anonymous === false && !!user.email_confirmed_at;
}
