"use client";

import Link from "next/link";
import { safeReturnPath } from "@/lib/auth-navigation";
import { useState } from "react";
import { LockKeyhole, LogIn } from "lucide-react";
import { browserDatabase } from "@/lib/supabase/browser";
import { useAnalyst } from "./auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AuthPanel({ initialMode = "signin", next = "/dashboard", initialError = "" }: { initialMode?: "signin" | "signup"; next?: string; initialError?: string }) {
  const { configured, ready } = useAnalyst();
  const [mode, setMode] = useState<"signin" | "signup" | "reset">(initialMode);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(initialError);
  if (!ready) return <p role="status" className="text-sm text-muted-foreground">Checking analyst session…</p>;
  if (!configured) return <p role="alert">Accounts are temporarily unavailable. Please try again later.</p>;
  return <section className="mx-auto max-w-lg space-y-5" aria-label="Analyst sign-in">
    <div><LockKeyhole className="mb-3 size-6 text-primary" aria-hidden="true" /><h2 className="text-xl font-semibold">{mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Welcome back"}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Log in to enter the pilot and return to your private reports.</p></div>
    <div className="flex flex-wrap items-center gap-2 text-sm"><Button asChild size="sm" variant={mode === "signin" ? "secondary" : "ghost"}><Link onClick={() => { setMode("signin"); setMessage(""); }} href={`/login?next=${encodeURIComponent(safeReturnPath(next))}`}>Log in</Link></Button><Button asChild size="sm" variant={mode === "signup" ? "secondary" : "ghost"}><Link onClick={() => { setMode("signup"); setMessage(""); }} href={`/register?next=${encodeURIComponent(safeReturnPath(next))}`}>Create account</Link></Button><Button size="sm" variant={mode === "reset" ? "secondary" : "ghost"} disabled={busy} onClick={() => { setMode("reset"); setMessage(""); }}>Forgot password</Button></div>
    <form key={mode} className="space-y-4" onSubmit={async event => {
      event.preventDefault(); const form = event.currentTarget, values = new FormData(form), db = browserDatabase()!;
      setBusy(true); setMessage("");
      const email = String(values.get("email")).trim(), password = String(values.get("password") ?? "");
      try {
        const redirectTo = `${window.location.origin}/auth/callback?${mode === "reset" ? "recovery=1" : `next=${encodeURIComponent(safeReturnPath(next))}`}`;
        const result = mode === "signup" ? await db.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
          : mode === "reset" ? await db.auth.resetPasswordForEmail(email, { redirectTo }) : await db.auth.signInWithPassword({ email, password });
        if (result.error) { setMessage(mode === "signin" ? "Unable to sign in. Check your email, password and email confirmation, then try again." : "The account request could not be completed. Email delivery may be unavailable; try again later or contact the project team."); return; }
        if (mode === "signin" || (mode === "signup" && "data" in result && "session" in result.data && result.data.session)) { window.location.replace(safeReturnPath(next)); return; }
        form.reset();
        setMessage(mode === "signup" ? "Check your email to confirm your account. Open the link in this browser to continue; if it opens elsewhere, return here and log in after confirming." : mode === "reset" ? "If the account is eligible, a password-reset email will arrive shortly." : "Signed in.");
      } catch { setMessage("The connection failed. Your request could not be confirmed; please try again."); }
      finally { setBusy(false); }
    }}>
      <label className="block text-sm font-medium">Email<Input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-2" disabled={busy} /></label>
      {mode !== "reset" ? <label className="block text-sm font-medium">Password<Input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 12 : 1} maxLength={128} className="mt-2" disabled={busy} />{mode === "signup" ? <span className="mt-1 block text-xs text-muted-foreground">Use at least 12 characters.</span> : null}</label> : null}
      <Button type="submit" disabled={busy}><LogIn aria-hidden="true" />{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset email" : "Log in to the pilot"}</Button>
      <p role="status" className="text-sm text-muted-foreground">{message}</p>
    </form>
  </section>;
}

export function PasswordRecovery() {
  const [message,setMessage] = useState(""), [busy,setBusy] = useState(false);
  return <form className="mx-auto max-w-md space-y-4" onSubmit={async event => {
    event.preventDefault(); const form=event.currentTarget; setBusy(true);
    try { const result=await browserDatabase()!.auth.updateUser({password:String(new FormData(form).get("password"))}); if(result.error)throw result.error; form.reset(); window.location.replace("/investigations"); }
    catch { setMessage("Password could not be updated. Try another password or request a new reset email."); } finally {setBusy(false);}
  }}><h2 className="text-xl font-semibold">Choose a new password</h2><label className="block text-sm">New password<Input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className="mt-2" /></label><Button disabled={busy}>Save new password</Button><p role="status">{message}</p></form>;
}
