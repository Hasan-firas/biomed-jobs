// تهريب النص قبل وضعه داخل HTML الإيميلات
export const esc = (t: unknown) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// رابط واتساب صحيح: 07xxxxxxxxx (عراقي) ← 9647xxxxxxxxx
export function waLink(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (/^07\d{9}$/.test(d)) d = "964" + d.slice(1);
  return `https://wa.me/${d}`;
}
