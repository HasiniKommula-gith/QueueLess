"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  Users, Check, Clock, Volume2, VolumeX, Pause, Play,
  Minus, Plus, Copy, Printer, LogOut,X
} from "lucide-react";
import { supabase, Business, Ticket } from "@/lib/supabase";
import { beep, unlockAudio } from "@/lib/beep";
import FeedbackCard from "./FeedbackCard";
import PaymentsCard from "./PaymentsCard";


const makeSlug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") +
  "-" + Math.random().toString(36).slice(2, 6);

export default function Dashboard() {
  const router = useRouter();
  const [biz, setBiz] = useState<Business | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [doneToday, setDoneToday] = useState(0);
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(true);
  const [copied, setCopied] = useState(false);
  const prevWaiting = useRef(-1);
  const soundRef = useRef(true);
  
  // browsers only allow sound after the first tap on the page
  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    return () => window.removeEventListener("pointerdown", unlockAudio);
  }, []);
  const bizId = biz?.id;

  // Only logged-in owners can see this page
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/login");
        return;
      }
      const { data } = await supabase
        .from("businesses").select("*").eq("owner_id", session.user.id).maybeSingle();
      setBiz(data);
      setReady(true);
    })();
  }, [router]);

  // Load everything for the dashboard
  const load = useCallback(async () => {
    if (!bizId) return;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const [t, d, b] = await Promise.all([
      supabase.from("tickets").select("*").eq("business_id", bizId)
        .in("status", ["waiting", "serving"]).order("token_number"),
      supabase.from("tickets").select("id", { count: "exact", head: true })
        .eq("business_id", bizId).eq("status", "done").gte("created_at", start.toISOString()),
      supabase.from("businesses").select("*").eq("id", bizId).maybeSingle(),
    ]);
    const list = (t.data ?? []) as Ticket[];
    const w = list.filter((x) => x.status === "waiting").length;
    if (prevWaiting.current >= 0 && w > prevWaiting.current && soundRef.current) beep(880);
    prevWaiting.current = w;
    setTickets(list);
    setDoneToday(d.count ?? 0);
    if (b.data) setBiz(b.data);
  }, [bizId]);

  // Live updates + backup refresh every 15 seconds
  useEffect(() => {
    if (!bizId) return;
    load();
    const channel = supabase
      .channel("dash-" + bizId)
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

  async function createBusiness(e: React.FormEvent) {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("businesses")
      .insert({ owner_id: user!.id, name: name.trim(), slug: makeSlug(name) })
      .select().single();
    if (error) return alert(error.message);
    setBiz(data);
  }

  const serving = tickets.find((t) => t.status === "serving");
  const waiting = tickets.filter((t) => t.status === "waiting");

  async function callNext() {
    if (serving) await supabase.from("tickets").update({ status: "done" }).eq("id", serving.id);
    if (waiting[0]) await supabase.from("tickets").update({ status: "serving" }).eq("id", waiting[0].id);
    load();
  }
  async function removeTicket(id: string) {
    await supabase.from("tickets").update({ status: "cancelled" }).eq("id", id);
    load();
  }
    async function setMaxQueue(n: number) {
    if (!biz || n < 1 || n > 500) return;
    const { error } = await supabase.from("businesses").update({ max_queue: n }).eq("id", biz.id);
    if (!error) setBiz({ ...biz, max_queue: n });
  }
    async function setJoinFee(n: number) {
    if (!biz || n < 0 || n > 10000) return;
    const { error } = await supabase.from("businesses").update({ join_fee: n }).eq("id", biz.id);
    if (!error) setBiz({ ...biz, join_fee: n });
  }
  async function togglePause() {
    if (!biz) return;
    await supabase.from("businesses").update({ is_open: !biz.is_open }).eq("id", biz.id);
    load();
  }
  async function setAvg(n: number) {
    if (!biz || n < 1 || n > 60) return;
    const { error } = await supabase.from("businesses").update({ avg_minutes: n }).eq("id", biz.id);
    if (!error) setBiz({ ...biz, avg_minutes: n });
  }
  function toggleSound() {
    const next = !sound;
    soundRef.current = next;
    setSound(next);
    if (next) beep(660);
  }
  async function logout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (!ready)
    return (
      <main className="dash dash-loading">
        <div className="skeleton" style={{ height: 60 }} />
        <div className="skeleton" style={{ height: 220 }} />
      </main>
    );

  if (!biz)
    return (
      <main className="auth-page">
        <motion.section
          className="auth-brand-panel business-brand-panel"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="auth-brand">Queue<span>Less</span></div>
          <div>
            <span className="auth-kicker">One queue. Every customer.</span>
            <h2>Set up your business in seconds.</h2>
            <p>Create a live queue, share your QR code, and manage arrivals from anywhere.</p>
          </div>
        </motion.section>
        <form onSubmit={createBusiness} className="auth-form">
          <span className="auth-kicker">First step</span>
          <h1>Name your business</h1>
          <label>
            Business name
            <input className="input" placeholder="e.g. Sharma Clinic" required
              value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="btn btn-primary w-full">Create queue</button>
        </form>
      </main>
    );

  const link = `${window.location.origin}/q/${biz.slug}`;
  const isLocal = /localhost|127\.0\.0\.1/.test(link);

  return (
    <main className="dash">
      <header className="dash-header">
        <div className="dash-title">
          <span className="dash-brand">Queue<span>Less</span></span>
          <h1>{biz.name}</h1>
          <span className={`pill ${biz.is_open ? "pill-ok" : "pill-paused"}`}>
            {biz.is_open && <span className="live-dot" />}
            {biz.is_open ? "Accepting customers" : "Paused"}
          </span>
        </div>
        <div className="dash-actions">
          <button onClick={toggleSound} className="btn btn-ghost btn-sm" title="Sound alerts" aria-label="Toggle sound alerts">
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button onClick={togglePause} className="btn btn-light btn-sm">
            {biz.is_open ? <Pause size={16} /> : <Play size={16} />}
            {biz.is_open ? "Pause queue" : "Resume queue"}
          </button>
          <button onClick={logout} className="btn btn-ghost btn-sm">
            <LogOut size={16} /> Log out
          </button>
        </div>
      </header>

      <section className="card settings-bar">
        <h2>Queue settings</h2>
        <label className="setting-field" title="New people can't join when the queue is full">
          <span>Max people waiting</span>
          <input type="number" min={1} max={500} className="input"
            defaultValue={biz.max_queue}
            onBlur={(e) => setMaxQueue(Number(e.target.value) || 30)} />
        </label>
        <label className="setting-field" title="Customers pay online to join. Set 0 for a free queue">
          <span>Joining fee (₹)</span>
          <input type="number" min={0} className="input"
            defaultValue={biz.join_fee}
            onBlur={(e) => setJoinFee(Number(e.target.value) || 0)} />
        </label>
        <div className="setting-field" title="Used for the wait estimate customers see">
          <span>Minutes per person</span>
          <div className="stepper">
            <button onClick={() => setAvg(biz.avg_minutes - 1)} aria-label="Decrease"><Minus size={14} /></button>
            <span>{biz.avg_minutes}</span>
            <button onClick={() => setAvg(biz.avg_minutes + 1)} aria-label="Increase"><Plus size={14} /></button>
          </div>
        </div>
      </section>

      <section className="dash-stats">
        <div className="stat">
          <div className="stat-icon"><Users size={20} /></div>
          <div><span className="stat-label">Waiting</span><span className="stat-value">{waiting.length}</span></div>
        </div>
        <div className="stat">
          <div className="stat-icon"><Check size={20} /></div>
          <div><span className="stat-label">Served today</span><span className="stat-value">{doneToday}</span></div>
        </div>
        <div className="stat">
          <div className="stat-icon"><Clock size={20} /></div>
          <div><span className="stat-label">Wait for last in line</span><span className="stat-value">{waiting.length * biz.avg_minutes} min</span></div>
        </div>
        <div className="stat">
          <div className="stat-icon"><Clock size={20} /></div>
          <div><span className="stat-label">Avg. per person</span><span className="stat-value">{biz.avg_minutes} min</span></div>
        </div>
      </section>

      <div className="dash-grid">
        <div className="dash-main">
          <motion.section layout className="card hero-card serving-card">
            <div className="serving-info">
              <span className="serving-label">Now serving</span>
              <AnimatePresence mode="popLayout">
                <motion.strong
                  key={serving?.id ?? "none"}
                  className="serving-token"
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -30, opacity: 0 }}
                >
                  {serving ? `#${serving.token_number}` : "-"}
                </motion.strong>
              </AnimatePresence>
              <span className="serving-name">{serving?.name ?? "Nobody yet"}</span>
            </div>
            <button onClick={callNext} disabled={!serving && waiting.length === 0} className="btn btn-white serving-btn">
              {waiting.length ? "Call next" : serving ? "Finish" : "Queue empty"}
            </button>
          </motion.section>

          <section className="card panel">
            <div className="panel-head">
              <h2>Waiting</h2>
              <span className="pill pill-ok">{waiting.length} in line</span>
            </div>
            <ul className="q-list">
              <AnimatePresence initial={false}>
                {waiting.map((t, i) => (
                  <motion.li key={t.id} layout
                    initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }}
                    className={`q-row ${i === 0 ? "q-row-next" : ""}`}>
                    <span className="q-token">#{t.token_number}</span>
                    <span className="q-name">
                      {t.name}
                      {i === 0 && <span className="pill pill-ok">Next</span>}
                    </span>
                    <span className="q-actions">
                      {t.paid && <span className="pill pill-ok">Paid</span>}
                      <button onClick={() => removeTicket(t.id)} className="icon-btn" title="Remove from queue" aria-label="Remove from queue">
                        <X size={16} />
                      </button>
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
              {waiting.length === 0 && (
                <li className="empty">No one is waiting. Share your QR code to get started.</li>
              )}
            </ul>
                    </section>

          <div className="dash-insights">
            <PaymentsCard bizId={biz.id} />
            <FeedbackCard bizId={biz.id} />
          </div>
        </div>

        <aside className="dash-side">
          <section className="card qr-card">
            <div className="print-area">
              <h2>{biz.name}</h2>
              <p className="qr-sub">Scan to join the queue</p>
              <div className="qr-box"><QRCodeSVG value={link} size={190} /></div>
              <p className="qr-link">{link}</p>
            </div>
            {isLocal && (
              <p className="amber-note">
                This QR only works on this computer. Deploy to Vercel and open the dashboard from your live link so it works on phones.
              </p>
            )}
            <div className="qr-actions">
              <button className="btn btn-primary"
                onClick={() => {
                  navigator.clipboard.writeText(link);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}>
                <Copy size={16} /> {copied ? "Copied!" : "Copy link"}
              </button>
              <button className="btn btn-light" onClick={() => window.print()}>
                <Printer size={16} /> Print
              </button>
            </div>
          </section>
        </aside>
          </div>
    </main>
  );
}