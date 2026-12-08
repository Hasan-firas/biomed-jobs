import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// فتح السيفي: RLS يضمن أن الشركة صاحبة الوظيفة أو المتقدم نفسه فقط يقدر يشوفه
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: a } = await supabase.from("applications").select("cv_path").eq("id", id).single();
  if (!a) return new NextResponse("غير مسموح", { status: 403 });
  const { data } = await supabase.storage.from("cvs").createSignedUrl(a.cv_path, 300);
  if (!data) return new NextResponse("غير مسموح", { status: 403 });
  return NextResponse.redirect(data.signedUrl);
}
