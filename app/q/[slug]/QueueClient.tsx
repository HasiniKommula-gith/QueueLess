"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star } from "lucide-react";
import { supabase, Business, Ticket } from "@/lib/supabase";
import { beep, turnAlert, unlockAudio } from "@/lib/beep";
import { useT, LangSwitcher, enText } from "@/lib/i18n";

const REASONS = [
  ["r1", enText.r1], ["r2", enText.r2], ["r3", enText.r3], ["r4", enText.r4], ["r5", enText.r5],
] as const;

type RzpResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (r: unknown) => void) => void;
    };
  }
}

function getDeviceId() {
  let id = localStorage.getItem("queueless-device");
  if (!id) {
    id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("queueless-device", id);
  }
  return id;
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function QueueClient({ slug }: { slug: string }) {
  const { t } = useT();
  const storageKey = `queueless-${slug}`;
  const [biz, setBiz] = useState<Business | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [active, setActive] = useState<Ticket[]>([]);
  const [mine, setMine] = useState<Ticket | null>(null);
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [leftDone, setLeftDone] = useState(false);
  const [reason, setReason] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [fbSent, setFbSent] = useState(false);
  const notified = useRef(false);
  const bizId = biz?.id;

  useEffect(() => {
    supabase.from("businesses").select("*").eq("slug", slug).maybeSingle()
      .then(({ data }) => (data ? setBiz(data) : setNotFound(true)));
  }, [slug]);

  const load = useCallback(async () => {
    if (!bizId) return;
    const { data } = await supabase.from("tickets").select("*").eq("business_id", bizId)
      .in("status", ["waiting", "serving"]).order("token_number");
    setActive((data ?? []) as Ticket[]);
    const id = localStorage.getItem(storageKey);
    if (id) {
      const { data: m } = await supabase.from("tickets").select("*").eq("id", id).maybeSingle();
      setMine(m);
    }
    const { data: b } = await supabase.from("businesses").select("*").eq("id", bizId).maybeSingle();
    if (b) setBiz(b);
  }, [bizId, storageKey]);

  useEffect(() => {
    if (!bizId) return;
    load();
    const channel = supabase
      .channel("q-" + bizId)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "tickets", filter: `business_id=eq.${bizId}` }, load)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "businesses", filter: `id=eq.${bizId}` }, load)
      .subscribe();
    const timer = setInterval(load, 15000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [bizId, load]);

  const serving = active.find((x) => x.status === "serving");
  const isLive = !!mine && (mine.status === "waiting" || mine.status === "serving");
  const ahead = isLive && mine
    ? active.filter((x) => x.status === "waiting" && x.token_number < mine.token_number).length
    : 0;

  useEffect(() => {
    if (!isLive) { notified.current = false; return; }
    if (mine?.status === "waiting" && ahead <= 2 && !notified.current) {
      notified.current = true;
      beep(660);
      navigator.vibrate?.(200);
    }
  }, [isLive, mine?.status, ahead]);

  // browsers only allow sound after the first tap on the page
  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    return () => window.removeEventListener("pointerdown", unlockAudio);
  }, []);

  // it is my turn: ring 3 beeps now and repeat every 5 seconds (up to 5 times)
  useEffect(() => {
    if (mine?.status !== "serving") return;
    let rings = 0;
    const ring = () => {
      turnAlert();
      navigator.vibrate?.([300, 150, 300, 150, 300]);
    };
    ring();
    const timer = setInterval(() => {
      rings += 1;
      if (rings >= 5) clearInterval(timer);
      else ring();
    }, 5000);
    return () => clearInterval(timer);
  }, [mine?.status]);

  useEffect(() => {
    if (!biz) return;
    if (isLive && mine) {
      document.title = mine.status === "serving" ? "Your turn now!" : `#${mine.token_number} - ${ahead} ahead`;
    } else {
      document.title = `${biz.name} - QueueLess`;
    }
  }, [biz, isLive, mine, ahead]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    unlockAudio();
    setBusy(true);
    setErr("");
    const { data, error } = await supabase.rpc("join_queue", {
      p_slug: slug, p_name: name, p_device: getDeviceId(),
    });
    setBusy(false);
    if (error) return setErr(error.message);
    localStorage.setItem(storageKey, data.id);
    setMine(data);
    load();
  }

  async function payAndJoin(e: React.FormEvent) {
    e.preventDefault();
    unlockAudio();
    setBusy(true);
    setErr("");
    try {
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Could not load the payment window. Check your internet.");
      const res = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, device: getDeviceId() }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error || "Could not start the payment");

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: "INR",
        name: biz?.name ?? "QueueLess",
        description: "Queue joining fee (non-refundable)",
        order_id: order.orderId,
        prefill: { name },
        theme: { color: "#4f46e5" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (resp: RzpResponse) => {
          const v = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          });
          const out = await v.json();
          if (!v.ok) {
            setErr((out.error || "We could not confirm your payment.") +
              " If money was deducted, please show your payment message at the counter.");
            setBusy(false);
            return;
          }
          localStorage.setItem(storageKey, out.ticket.id);
          setMine(out.ticket);
          setBusy(false);
          load();
        },
      });
      rzp.on("payment.failed", () => {
        setErr(t("payFail"));
        setBusy(false);
      });
      rzp.open();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Something went wrong");
      setBusy(false);
    }
  }

  async function confirmLeave() {
    if (!mine) return;
    setBusy(true);
    await supabase.rpc("leave_queue", {
      p_ticket_id: mine.id, p_reason: reason || null, p_comment: comment.trim() || null,
    });
    setBusy(false);
    localStorage.removeItem(storageKey);
    setMine(null);
    setLeaving(false);
    setLeftDone(true);
    setReason("");
    setComment("");
    load();
  }

  async function sendRating() {
    if (!mine || !rating) return;
    setBusy(true);
    await supabase.rpc("submit_feedback", {
      p_ticket_id: mine.id, p_rating: rating, p_comment: comment.trim() || null,
    });
    setBusy(false);
    setFbSent(true);
  }

  function reset() {
    localStorage.removeItem(storageKey);
    setMine(null);
    setName("");
    setAgree(false);
    setRating(0);
    setComment("");
    setReason("");
    setFbSent(false);
    setLeftDone(false);
    setLeaving(false);
  }

    if (notFound) return <p className="empty">{t("notExist")}</p>;
  if (!biz)
    return (
      <main className="customer-shell">
        <div className="customer-page">
          <div className="skeleton" style={{ height: 40 }} />
          <div className="skeleton" style={{ height: 150 }} />
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      </main>
    );

  const hasFee = biz.join_fee > 0;
  const showServing = !leftDone && !(mine && (mine.status === "done" || mine.status === "cancelled"));

  return (
    <main className="customer-shell">
      <div className="customer-page">
        <div className="customer-header">
          <span className="customer-brand">Queue<span>Less</span></span>
          <LangSwitcher />
        </div>

        <div className="customer-business">
          <h1>{biz.name}</h1>
          <span className="pill pill-ok"><span className="live-dot" /> {t("liveQueue")}</span>
        </div>

             {showServing && (
          <div className="card hero-card customer-serving">
            <p className="customer-serving-label">{t("nowServing")}</p>
            <AnimatePresence mode="popLayout">
              <motion.p
                key={serving?.token_number ?? 0}
                className="customer-serving-token"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
              >
                {serving ? `#${serving.token_number}` : "-"}
              </motion.p>
            </AnimatePresence>
          </div>
        )}
        <AnimatePresence mode="wait">
          {!mine && !leftDone && biz.is_open && (
            <motion.form key="join" onSubmit={hasFee ? payAndJoin : join} className="card form-card customer-join"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="form-title">
                {t("waitingNow", { n: active.filter((x) => x.status === "waiting").length })}
              </p>
              {hasFee && (
                <div className="notice-warn">
                  <b>{t("feeTitle", { fee: biz.join_fee })}</b>
                  <br />
                  {t("feeWarn")}
                </div>
              )}
              <input className="input" placeholder={t("yourName")} required maxLength={40}
                value={name} onChange={(e) => setName(e.target.value)} />
              {hasFee && (
                <label className="check">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>{t("agree")}</span>
                </label>
              )}
              {err && <p className="err">{err}</p>}
              <button className="btn btn-primary btn-block" disabled={busy || !name.trim() || (hasFee && !agree)}>
                {busy ? t("pleaseWait") : hasFee ? t("payJoin", { fee: biz.join_fee }) : t("join")}
              </button>
            </motion.form>
          )}

          {!mine && !leftDone && !biz.is_open && (
            <motion.div key="paused" className="card state-card"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p className="state-title">{t("paused")}</p>
              <p className="muted">{t("pausedHint")}</p>
            </motion.div>
          )}

          {!mine && leftDone && (
            <motion.div key="left" className="card state-card"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <p className="state-title">{t("leftTitle")}</p>
              <p className="muted">{t("leftHint")}</p>
              <button onClick={reset} className="btn btn-primary">{t("joinAgain")}</button>
            </motion.div>
          )}

          {isLive && mine!.status === "waiting" && !leaving && (
            <motion.div key="wait" className="card ticket"
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <p className="muted">{t("yourToken")}</p>
              <p className="ticket-number">#{mine!.token_number}</p>
              <div className="ticket-divider" />

              <div className={`ticket-ahead ${ahead <= 2 ? "is-near" : ""}`}>
                <AnimatePresence mode="popLayout">
                  <motion.p key={ahead} className="ahead-number"
                    initial={{ scale: 1.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                    {ahead}
                  </motion.p>
                </AnimatePresence>
                <p className="muted">{ahead === 1 ? t("aheadOne") : t("aheadMany")}</p>
                <div className="ahead-dots">
                  {Array.from({ length: Math.min(ahead, 8) }).map((_, i) => (
                    <motion.span key={i} className="dot"
                      initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05 }} />
                  ))}
                  <motion.span className="dot dot-me" animate={{ scale: [1, 1.25, 1] }}
                    transition={{ repeat: Infinity, duration: 1.6 }} />
                </div>
                <p className="muted">{t("minWait", { n: (ahead + 1) * biz.avg_minutes })}</p>
                {ahead <= 2 && <p className="near-msg">{t("almost")}</p>}
              </div>

              {mine!.paid && <p className="paid-msg">{t("paidOk")}</p>}
              {mine!.paid && <div className="notice-warn">{t("noRefund")}</div>}
              <p className="hint">{t("keepOpen")}</p>
              <button onClick={() => setLeaving(true)} className="btn btn-ghost btn-sm leave-btn">
                {t("leave")}
              </button>
            </motion.div>
          )}

          {isLive && mine!.status === "waiting" && leaving && (
            <motion.div key="leaving" className="card form-card"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="state-title">{t("leaveTitle")}</p>
              {mine!.paid && <div className="notice-warn">{t("noRefund")}</div>}
              <p className="muted">{t("leaveHint", { n: mine!.token_number })}</p>
              <div className="chips">
                {REASONS.map(([k, en]) => (
                  <button type="button" key={k} onClick={() => setReason(reason === en ? "" : en)}
                    className={`chip ${reason === en ? "chip-on" : ""}`}>
                    {t(k)}
                  </button>
                ))}
              </div>
              <textarea className="input" rows={2} maxLength={300} placeholder={t("anything")}
                value={comment} onChange={(e) => setComment(e.target.value)} />
              <button onClick={confirmLeave} disabled={busy} className="btn btn-danger btn-block">
                {busy ? t("leaving") : t("leave")}
              </button>
              <button onClick={() => setLeaving(false)} className="btn btn-primary btn-block">{t("stay")}</button>
            </motion.div>
          )}

          {isLive && mine!.status === "serving" && (
            <motion.div key="turn" className="card green-card state-card"
              initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: [1, 1.04, 1], opacity: 1 }}
              transition={{ repeat: Infinity, duration: 1.5 }}>
              <p className="turn-emoji">🎉</p>
              <p className="state-title">{t("yourTurn")}</p>
              <p>{t("goCounter")}</p>
            </motion.div>
          )}

          {mine && mine.status === "done" && !fbSent && (
            <motion.div key="rate" className="card state-card"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="state-title">{t("thanksVisit")}</p>
              <p className="muted">{t("howWas")}</p>
              <div className="star-row">
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button key={n} type="button" className="star-btn"
                    whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
                    onClick={() => setRating(n)} aria-label={`${n}`}>
                    <Star size={38} color={n <= rating ? "#f59e0b" : "#cbd5e1"} fill={n <= rating ? "#f59e0b" : "none"} />
                  </motion.button>
                ))}
              </div>
              <textarea className="input" rows={2} maxLength={300} placeholder={t("comments")}
                value={comment} onChange={(e) => setComment(e.target.value)} />
              <button onClick={sendRating} disabled={!rating || busy} className="btn btn-primary btn-block">
                {busy ? t("sending") : t("sendFb")}
              </button>
              <button onClick={reset} className="btn btn-ghost btn-sm">{t("skip")}</button>
            </motion.div>
          )}

          {mine && mine.status === "done" && fbSent && (
            <motion.div key="thanks" className="card state-card"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <p className="turn-emoji">🙏</p>
              <p className="state-title">{t("thanksFb")}</p>
              <button onClick={reset} className="btn btn-primary">{t("joinAgain")}</button>
            </motion.div>
          )}

          {mine && mine.status === "cancelled" && (
            <motion.div key="removed" className="card state-card"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p className="state-title">{t("removed")}</p>
              <p className="muted">{t("removedHint")}</p>
              <button onClick={reset} className="btn btn-primary">{t("joinAgain")}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}