import Link from "next/link";

// تبويبات ثابتة بنفس المكان بالصفحتين حتى ما تتحرك عند التبديل
export default function JobTabs({ on }: { on: "site" | "external" }) {
  return (
    <nav className="tabs jobtabs" aria-label="نوع الوظائف">
      <Link href="/" className={on === "site" ? "on" : ""} aria-current={on === "site" ? "page" : undefined}>وظائف المنصة</Link>
      <Link href="/external" className={on === "external" ? "on" : ""} aria-current={on === "external" ? "page" : undefined}>وظائف من القنوات</Link>
    </nav>
  );
}
