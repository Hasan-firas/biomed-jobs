import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { CHANNELS, fetchChannel } from "@/lib/telegram";

// سحب يومي تلقائي (Vercel Cron). Vercel يرسل CRON_SECRET بالهيدر، ونفس القيمة مخزونة بقاعدة البيانات
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("unauthorized", { status: 401 });
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  let added = 0;
  for (const ch of CHANNELS) {
    const rows = await fetchChannel(ch, 3);
    const { data, error } = await supabase.rpc("cron_import_external", { rows, key: secret });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    added += data ?? 0;
  }
  return NextResponse.json({ ok: true, added });
}
