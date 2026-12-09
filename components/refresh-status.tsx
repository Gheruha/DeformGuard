"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function RefreshStatus() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
      aria-live="polite"
    >
      <RefreshCw className={isPending ? "animate-spin" : ""} aria-hidden="true" size={16} />
      {isPending ? "Checking connection…" : "Refresh connection"}
    </Button>
  );
}
