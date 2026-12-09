import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// صفحة تشخيص مؤقتة: تبين هل الجلسة موجودة وهل ملف المستخدم يقرأ
export async function GET() {
  const supabase = await createClient();
  const names = (await cookies()).getAll().map(c => c.name);
  const { data: { user }, error: userErr } = await supabase.auth.getUser();
  let profile = null, profileErr = null;
  if (user) {
    const r = await supabase.from("profiles").select("role, email").eq("id", user.id).maybeSingle();
    profile = r.data; profileErr = r.error;
  }
  return NextResponse.json({ cookies: names, user: user ? { id: user.id, email: user.email, confirmed: !!user.email_confirmed_at } : null, userErr: userErr?.message ?? null, profile, profileErr });
}
