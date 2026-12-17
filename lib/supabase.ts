import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type Ticket = {
  id: string;
  business_id: string;
  name: string;
  token_number: number;
  status: "waiting" | "serving" | "done" | "cancelled";
  paid: boolean;
};

export type Business = {
  id: string;
  name: string;
  slug: string;
  avg_minutes: number;
  is_open: boolean;
  max_queue: number;
  join_fee: number;
};
