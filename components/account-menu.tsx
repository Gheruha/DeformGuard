"use client";

import Link from "next/link";
import { useState } from "react";
import { FileText, LogIn, LogOut, Map, UserPlus, UserRound } from "lucide-react";
import { useAnalyst } from "@/components/investigations/auth-provider";
import { browserDatabase } from "@/lib/supabase/browser";
import { registeredUser } from "@/lib/auth-navigation";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function AccountMenu() {
  const { user, ready } = useAnalyst();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const signedIn = registeredUser(user);
  return <div className="relative">
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="rounded-full" aria-label="Account menu" disabled={!ready || busy}><UserRound aria-hidden="true" className="size-4" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel><span className="block">{signedIn ? "Your workspace" : "Welcome to DeformGuard"}</span>{signedIn ? <span className="mt-1 block truncate text-xs font-normal text-muted-foreground">{user?.email}</span> : null}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {signedIn ? <>
          <DropdownMenuItem asChild><Link href="/investigations"><FileText aria-hidden="true" />My reports</Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link href="/dashboard"><Map aria-hidden="true" />Open pilot</Link></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={busy} onSelect={async () => {
            setBusy(true); setError("");
            try {
              const result = await browserDatabase()!.auth.signOut({ scope: "local" });
              if (result.error) throw result.error;
              window.location.replace("/");
            } catch { setError("Logout failed. Please try again."); setBusy(false); }
          }}><LogOut aria-hidden="true" />Log out</DropdownMenuItem>
        </> : <>
          <DropdownMenuItem asChild><Link href="/login"><LogIn aria-hidden="true" />Log in</Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link href="/register"><UserPlus aria-hidden="true" />Create account</Link></DropdownMenuItem>
        </>}
      </DropdownMenuContent>
    </DropdownMenu>
    {error ? <p role="alert" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-lg border bg-background p-3 text-sm">{error}</p> : null}
  </div>;
}
