import { redirect } from "next/navigation";
import { validatedSession } from "@/lib/supabase/server";
import { PasswordRecovery } from "@/components/investigations/auth-panel";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
export const dynamic = "force-dynamic";
export default async function ResetPassword() {
  if (!await validatedSession()) redirect("/login?error=confirmation");
  return <><SiteHeader /><main id="main-content" className="page-width min-h-[70vh] py-16"><PasswordRecovery /></main><SiteFooter /></>;
}
