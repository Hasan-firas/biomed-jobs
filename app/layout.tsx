import "./globals.css";
import Link from "next/link";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "وظائف الهندسة الطبية", description: "منصة وظائف الهندسة الطبية في الوطن العربي" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { supabase, profile } = await getUser();
  let unread = 0, unreadMsgs = 0;
  if (profile) {
    const [n, m] = await Promise.all([
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false).not("link", "like", "/chat/%"),
      supabase.from("messages").select("id", { count: "exact", head: true }).eq("read", false).neq("sender_id", profile.id),
    ]);
    unread = n.count ?? 0; unreadMsgs = m.count ?? 0;
  }
  return (
    <html lang="ar" dir="rtl">
      <head><link rel="icon" href="/logo.png" /><link rel="manifest" href="/manifest.json" /><meta name="theme-color" content="#f59e0b" /><link rel="apple-touch-icon" href="/icon.png" /><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&display=swap" rel="stylesheet" /></head>
      <body>
        <header><div className="in">
          <Link href="/" className="logo"><img src="/logo.png" alt="" />وظائف الهندسة الطبية</Link>
          {!profile && <><Link href="/auth/login">دخول</Link><Link href="/auth/signup">حساب جديد</Link></>}
          {(profile?.role === "company" || profile?.role === "applicant") && <Link href="/chats" className="navchat">المحادثات{unreadMsgs > 0 && <span className="count">{unreadMsgs}</span>}</Link>}
          {profile?.role === "company" && <Link href="/company">لوحة الشركة</Link>}
          {profile?.role === "applicant" && <Link href="/me">طلباتي</Link>}
          {profile?.role === "admin" && <Link href="/admin">الإدارة</Link>}
          {(profile?.role === "company" || profile?.role === "applicant") && (
            <Link href="/notifications" className="bell" aria-label="الإشعارات" title="الإشعارات">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
              {unread > 0 && <span className="count">{unread > 99 ? "99+" : unread}</span>}
            </Link>
          )}
          {profile && <form action="/auth/signout" method="post"><button className="sec">خروج</button></form>}
        </div></header>
        <main>{children}</main>
        <footer>
          <div className="dev">
            <img src="/developer.jpg" alt="مطور الموقع" />
            <div>
              <div className="muted">مطوّر الموقع</div>
              <b>لأي استفسار أو اقتراح تواصل معي</b>
              <a className="insta" href="https://www.instagram.com/z29u/" target="_blank" rel="noopener noreferrer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>
                <span dir="ltr">@z29u</span>
              </a>
            </div>
          </div>
          <div className="muted">© {new Date().getFullYear()} وظائف الهندسة الطبية</div>
          <div className="muted credit">صورة الواجهة: <a href="https://commons.wikimedia.org/wiki/File:MRI_Scanner_at_Narayana_Multispeciality_Hospital,_Jaipur.jpg" target="_blank" rel="noopener noreferrer">GeorgeWilliams21</a>، <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></div>
        </footer>
      </body>
    </html>
  );
}
