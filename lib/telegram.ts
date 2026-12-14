// سحب الإعلانات من المعاينة العامة لقنوات التليگرام (t.me/s/<channel>)
export const CHANNELS = ["biomedicaljobs96"];

export type ExtJob = { source: string; source_url: string; title: string; body: string; emails: string[]; phones: string[]; posted_at: string };

const decode = (s: string) => s
  .replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

export function phonesOf(t: string) {
  const out = new Set<string>();
  for (const m of t.matchAll(/(?:\+?964|0)\s?7[\d\s-]{8,12}/g)) {
    let d = m[0].replace(/\D/g, "");
    if (d.startsWith("964")) d = "0" + d.slice(3);
    if (/^07\d{9}$/.test(d)) out.add(d);
  }
  return [...out];
}

export function titleOf(t: string) {
  const lines = t.split("\n").map(l => l.replace(/^[\s📢🔴🚨✅🔹📌⭐️#*_-]+/u, "").trim()).filter(l => l.length > 3);
  const generic = /^(إعلان|اعلان)\s*(توظيف|وظيفة|وظيفي)|^we.?re\s+hiring|^we\s+are\s+hiring|^job\s+(vacancy|opportunity|announcement)|^فرصة\s+عمل|^مطلوب\s*$/i;
  const i = lines.findIndex(x => /مطلوب|وظيف|تعلن|حاجة|hiring|vacanc|position|job|مهندس|مندوب/i.test(x));
  let l = lines[i < 0 ? 0 : i] ?? "إعلان وظيفة";
  if (generic.test(l) && l.length < 40 && lines[(i < 0 ? 0 : i) + 1]) l = lines[(i < 0 ? 0 : i) + 1];
  return l.length > 110 ? l.slice(0, 107) + "…" : l;
}

export const emailsOf = (t: string) => [...new Set((t.match(/[\w.+-]+@[\w-]+\.[\w.-]*\w/g) ?? []).map(e => e.toLowerCase()))];

export async function fetchChannel(ch: string, pages = 3): Promise<ExtJob[]> {
  const out: ExtJob[] = [];
  let url = `https://t.me/s/${ch}`;
  for (let i = 0; i < pages; i++) {
    const html = await fetch(url, { cache: "no-store" }).then(r => r.text());
    const blocks = html.split('class="tgme_widget_message_wrap').slice(1);
    let min = Infinity;
    for (const b of blocks) {
      const id = b.match(new RegExp(`data-post="${ch}/(\\d+)"`))?.[1];
      const txt = b.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/)?.[1];
      const date = b.match(/datetime="([^"]+)"/)?.[1];
      if (!id || !txt || !date) continue;
      min = Math.min(min, +id);
      const body = decode(txt);
      const emails = emailsOf(body);
      const phones = phonesOf(body);
      if (!emails.length && !phones.length) continue; // فقط الإعلانات اللي بيها طريقة تقديم
      out.push({ source: ch, source_url: `https://t.me/${ch}/${id}`, title: titleOf(body), body, emails, phones, posted_at: date });
    }
    if (!isFinite(min)) break;
    url = `https://t.me/s/${ch}?before=${min}`;
  }
  return out;
}
