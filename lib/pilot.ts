import "server-only";
import { cache } from "react";
import { queryPilot } from "./pilot-query";

export const getPilotStatus = cache(() => queryPilot({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
}));
