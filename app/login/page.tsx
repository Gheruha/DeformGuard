import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage } from "@/components/account-page";
import { safeReturnPath } from "@/lib/auth-navigation";
import { validatedSession } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Log in", robots: { index: false, follow: false } };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams, next = safeReturnPath(params.next);
  if (await validatedSession()) redirect(next);
  return <AccountPage mode="signin" next={next} error={params.error ? "This confirmation link could not be completed. Try signing in, or request a new email in the same browser." : undefined} />;
}
