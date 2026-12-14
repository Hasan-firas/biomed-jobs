import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const supabase = await createClient();
  const { error } = code ? await supabase.auth.exchangeCodeForSession(code) : { error: true };
  const to = error
    ? "/auth/login?error=" + encodeURIComponent("رابط التفعيل غير صالح أو منتهي. سجّل دخول، وإذا الحساب غير مفعّل سجّل من جديد.")
    : "/?msg=" + encodeURIComponent("تم تفعيل حسابك بنجاح");
  return NextResponse.redirect(new URL(to, url.origin));
}
