"use server";
import { revalidatePath } from "next/cache";
import webpushModule from "@/lib/push";
import { getUser } from "@/lib/supabase/server";

export async function sendMessage(appId: number, fd: FormData) {
  const { supabase, user } = await getUser();
  const body = String(fd.get("body") || "").trim().slice(0, 2000);
  if (!user || !body) return;
  const { error } = await supabase.from("messages").insert({ application_id: appId, sender_id: user.id, body });
  if (!error) await webpushModule(supabase, appId, { title: "💬 رسالة جديدة", body: body.slice(0, 120), url: `/chat/${appId}` });
  revalidatePath(`/chat/${appId}`);
}
