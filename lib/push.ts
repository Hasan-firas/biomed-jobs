import * as webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

// يرسل إشعار هاتف لكل أجهزة المتقدم صاحب الطلب
export async function pushToApplicant(supabase: SupabaseClient, appId: number, msg: { title: string; body: string; url: string }) {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: sub } = process.env;
  if (!pub || !priv) return;
  webpush.setVapidDetails(sub || "mailto:admin@example.com", pub, priv);
  const { data: subs } = await supabase.rpc("push_targets", { app_id: appId });
  await Promise.all((subs ?? []).map((s: any) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg))
      .catch((e) => console.error("push failed", e.statusCode))));
}
