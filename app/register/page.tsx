import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage } from "@/components/account-page";
import { safeReturnPath } from "@/lib/auth-navigation";
import { validatedSession } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeReturnPath((await searchParams).next);
  if (await validatedSession()) redirect(next);
  return <AccountPage mode="signup" next={next} />;
}
