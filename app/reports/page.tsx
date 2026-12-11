import { redirect } from "next/navigation";
import { requireAnalyst } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function Reports() {
  await requireAnalyst("/reports");
  redirect("/investigations");
}
