import Link from "next/link";
import { signup } from "../actions";
import { COUNTRIES } from "@/lib/constants";

export default async function Signup({ searchParams }: { searchParams: Promise<{ role?: string; error?: string }> }) {
  const { role = "applicant", error } = await searchParams;
  const isCo = role === "company";
  return (
    <div className="card" style={{ maxWidth: 480, margin: "auto" }}>
      <h2>حساب جديد</h2>
      <p><Link href="?role=applicant" className={isCo ? "btn sec" : "btn"}>مهندس / متقدم</Link>{" "}
         <Link href="?role=company" className={isCo ? "btn" : "btn sec"}>شركة / جهة توظيف</Link></p>
      {error && <div className="msg err">{error}</div>}
      <form action={signup} className="stack">
        <input type="hidden" name="role" value={role} />
        {isCo ? <label>اسم الشركة<input name="company_name" required /></label>
              : <label>الاسم الكامل<input name="full_name" required /></label>}
        <label>الدولة<select name="country" required>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>رقم الهاتف<input name="phone" type="tel" dir="ltr" /></label>
        <label>البريد الإلكتروني<input name="email" type="email" required dir="ltr" /></label>
        <label>كلمة المرور<input name="password" type="password" minLength={8} required dir="ltr" /></label>
        {isCo && <p className="muted">ستتم مراجعة حساب الشركة وتوثيقه قبل نشر الإعلانات، لحماية المتقدمين من الإعلانات الوهمية.</p>}
        <button>إنشاء الحساب</button>
      </form>
    </div>
  );
}
