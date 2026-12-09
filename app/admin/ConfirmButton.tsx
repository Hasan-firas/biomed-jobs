"use client";
export default function ConfirmButton({ msg, children }: { msg: string; children: React.ReactNode }) {
  return <button className="danger" onClick={(e) => { if (!confirm(msg)) e.preventDefault(); }}>{children}</button>;
}
