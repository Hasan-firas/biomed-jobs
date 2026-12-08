"use server";
import { getUser } from "@/lib/supabase/server";

export async function savePushSub(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const { supabase, user } = await getUser();
  if (!user) return false;
  const { error } = await supabase.from("push_subscriptions").upsert(
    { user_id: user.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth }, { onConflict: "endpoint" });
  return !error;
}
