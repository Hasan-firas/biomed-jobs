import * as webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

// يرسل إشعار هاتف لكل أجهزة المتقدم صاحب الطلب
type Msg = { title: string; body: string; url: string };

export async function pushToApplicant(supabase: SupabaseClient, appId: number, msg: Msg) {
  return send(supabase, "push_targets", appId, msg);
}

// في المحادثة: يرسل للطرف الثاني (شركة أو متقدم)
export default async function pushToChatPeer(supabase: SupabaseClient, appId: number, msg: Msg) {
  return send(supabase, "chat_push_targets", appId, msg);
}

export async function pushNewJob(supabase: SupabaseClient, jobId: number, msg: Msg) {
  return send(supabase, "new_job_push_targets", jobId, msg);
}

async function send(supabase: SupabaseClient, fn: string, appId: number, msg: Msg) {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: sub } = process.env;
  if (!pub || !priv) return;
  webpush.setVapidDetails(sub || "mailto:admin@example.com", pub, priv);
  const { data: subs } = await supabase.rpc(fn, fn === "push_targets" ? { app_id: appId } : fn === "new_job_push_targets" ? { jid: appId } : { app: appId });
  await Promise.all((subs ?? []).map((s: any) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg))
      .catch((e) => console.error("push failed", e.statusCode))));
}
