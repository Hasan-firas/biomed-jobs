import Link from "next/link";
import { login } from "../actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { msg, error } = await searchParams;
  return (
    <div className="card" style={{ maxWidth: 420, margin: "auto" }}>
      <h2>تسجيل الدخول</h2>
      {msg && <div className="msg">{msg}</div>}
      {error && <div className="msg err">{error}</div>}
      <form action={login} className="stack">
        <label>البريد الإلكتروني<input name="email" type="email" required dir="ltr" /></label>
        <label>كلمة المرور<input name="password" type="password" required dir="ltr" /></label>
        <button>دخول</button>
      </form>
      <p className="muted">ما عندك حساب؟ <Link href="/auth/signup">سجّل الآن</Link></p>
    </div>
  );
}
