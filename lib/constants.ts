export const COUNTRIES = ["العراق","السعودية","الإمارات","الكويت","قطر","البحرين","عُمان","الأردن","لبنان","سوريا","فلسطين","مصر","ليبيا","تونس","الجزائر","المغرب","السودان","اليمن","موريتانيا"];
export const DEGREES = ["دبلوم","بكالوريوس","ماجستير","دكتوراه"];
export const SPECIALTIES = ["أجهزة التصوير الطبي","أجهزة المختبرات","العناية المركزة والعمليات","الصيانة العامة","مبيعات الأجهزة الطبية","الدعم الفني والتطبيقات","الجودة والمعايرة","الأطراف الصناعية","أخرى"];
export const JOB_TYPES = ["دوام كامل","دوام جزئي","عقد","تدريب"];
export const STATUS: Record<string, string> = { new: "جديد", shortlisted: "مرشح", interview: "مقابلة", rejected: "مرفوض", hired: "مقبول" };
export const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://biomed-jobs.vercel.app";
