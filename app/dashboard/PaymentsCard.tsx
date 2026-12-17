"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

type Pay = { id: string; name: string; amount: number; status: "paid" | "refunded"; created_at: string };

export default function PaymentsCard({ bizId }: { bizId: string }) {
  const [items, setItems] = useState<Pay[]>([]);
  const [busyId, setBusyId] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.from("payments").select("id,name,amount,status,created_at")
      .eq("business_id", bizId).in("status", ["paid", "refunded"])
      .order("created_at", { ascending: false }).limit(20);
    setItems((data ?? []) as Pay[]);
  }, [bizId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  async function refund(p: Pay) {
    if (!confirm(`Refund ₹${p.amount / 100} to ${p.name}? This cannot be undone.`)) return;
    setBusyId(p.id);
    setMsg("");
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/payment/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
      body: JSON.stringify({ paymentRowId: p.id }),
    });
    const out = await res.json();
    setBusyId("");
    setMsg(res.ok ? `Refunded ₹${p.amount / 100} to ${p.name}` : out.error || "Refund failed");
    load();
  }

  const net = items.filter((i) => i.status === "paid").reduce((s, i) => s + i.amount, 0) / 100;
  const back = items.filter((i) => i.status === "refunded").reduce((s, i) => s + i.amount, 0) / 100;

    return (
    <section className="card panel">
      <div className="panel-head">
        <h2>Payments</h2>
        <div className="panel-tags">
          <span className="pill pill-ok">Collected ₹{net}</span>
          <span className="pill pill-paused">Refunded ₹{back}</span>
        </div>
      </div>
      {msg && <p className="amber-note panel-note">{msg}</p>}
      <ul className="panel-list">
        {items.map((p) => (
          <li key={p.id} className="panel-item">
            <span>
              <span className="panel-name">{p.name}</span>{" "}
              <small>
                ₹{p.amount / 100} · {new Date(p.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </small>
            </span>
            {p.status === "paid" ? (
              <button className="btn btn-danger btn-sm" disabled={busyId === p.id} onClick={() => refund(p)}>
                {busyId === p.id ? "Refunding..." : "Refund"}
              </button>
            ) : (
              <span className="pill pill-paused">Refunded</span>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="empty">No payments yet.</li>}
      </ul>
    </section>
  );
}