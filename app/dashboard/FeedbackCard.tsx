"use client";
import { useEffect, useState, useCallback } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Feedback = {
  id: string;
  kind: "left" | "completed";
  rating: number | null;
  reason: string | null;
  comment: string | null;
  created_at: string;
};

export default function FeedbackCard({ bizId }: { bizId: string }) {
  const [items, setItems] = useState<Feedback[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase.from("feedback").select("*").eq("business_id", bizId)
      .order("created_at", { ascending: false }).limit(30);
    setItems((data ?? []) as Feedback[]);
  }, [bizId]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel("fb-" + bizId)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "feedback", filter: `business_id=eq.${bizId}` }, load)
      .subscribe();
    const timer = setInterval(load, 30000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [bizId, load]);

  const rated = items.filter((i) => i.rating);
  const avg = rated.length ? (rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length).toFixed(1) : "-";
  const leftCount = items.filter((i) => i.kind === "left").length;

   return (
    <section className="card panel">
      <div className="panel-head">
        <h2>Customer feedback</h2>
        <div className="panel-tags">
          <span className="pill pill-ok"><Star size={14} fill="#047857" /> {avg} avg ({rated.length})</span>
          <span className="pill pill-paused">{leftCount} left early</span>
        </div>
      </div>
      <ul className="panel-list">
        {items.slice(0, 8).map((f) => (
          <li key={f.id} className="panel-item">
            {f.kind === "completed" ? (
              <span className="stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={16} color={n <= (f.rating ?? 0) ? "#f59e0b" : "#cbd5e1"}
                    fill={n <= (f.rating ?? 0) ? "#f59e0b" : "none"} />
                ))}
              </span>
            ) : (
              <b style={{ color: "#b45309" }}>Left: {f.reason}</b>
            )}
            <small>
              {new Date(f.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </small>
            {f.comment && <p>{f.comment}</p>}
          </li>
        ))}
        {items.length === 0 && (
          <li className="empty">No feedback yet. It will appear here as customers respond.</li>
        )}
      </ul>
    </section>
  );
}