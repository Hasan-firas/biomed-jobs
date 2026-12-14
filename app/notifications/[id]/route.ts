import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// فتح إشعار: يتعلّم كمقروء ثم ينقل للصفحة المرتبطة
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: n } = await supabase.from("notifications").update({ read: true }).eq("id", id).select("link").single();
  revalidatePath("/", "layout");
  const link = n?.link && n.link.startsWith("/") && !n.link.startsWith("//") && !n.link.startsWith("/\\") ? n.link : "/notifications";
  return NextResponse.redirect(new URL(link, req.url));
}
