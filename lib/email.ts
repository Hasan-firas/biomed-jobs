// إرسال إيميل عبر Resend. إذا لم يُضبط المفتاح يتم التخطي بهدوء.
export async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY || !to) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html: `<div dir="rtl">${html}</div>` }),
    });
  } catch (e) { console.error("email failed", e); }
}
