"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { QrCode, Smartphone, BellRing } from "lucide-react";

const steps = [
  { icon: QrCode, title: "Scan", text: "Customer scans your QR code at the door." },
  { icon: Smartphone, title: "Join", text: "Enters a name and gets a live token." },
  { icon: BellRing, title: "Get called", text: "Watches their position and arrives just in time." },
];

export default function Home() {
  return (
    <main className="landing-shell">
      <header className="landing-header">
        <Link href="/" className="landing-brand" aria-label="QueueLess home">
          <span>Queue</span><strong>Less</strong>
        </Link>
        <Link href="/login" className="btn btn-primary landing-login">
          Get started free
        </Link>
      </header>

      <section className="landing-hero">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          <span className="hero-eyebrow">Virtual queues, simplified</span>
          <h1>
            Less waiting.<br />
            <span>More living.</span>
          </h1>
          <p>
            Skip paper tokens and crowded waiting rooms. Manage every customer
            in a calm, live virtual queue.
          </p>
          <Link href="/login" className="btn btn-primary hero-cta">
            Get started free
            <span aria-hidden="true">→</span>
          </Link>
        </motion.div>

        <motion.div
          className="queue-preview"
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.55 }}
          aria-label="Live queue preview"
        >
          <div className="preview-top">
            <div>
              <span className="preview-label">Live queue</span>
              <strong>Downtown Clinic</strong>
            </div>
            <span className="preview-status"><i /> Open</span>
          </div>
          <div className="preview-count">
            <span>Now serving</span>
            <strong>A-12</strong>
          </div>
          <div className="preview-people">
            <div><span className="token">A-13</span><span>Next</span></div>
            <div><span className="token">A-14</span><span>4 min</span></div>
            <div><span className="token">A-15</span><span>8 min</span></div>
          </div>
        </motion.div>
      </section>

      <section className="steps-section" aria-label="How QueueLess works">
        <div className="steps-heading">
          <span>How it works</span>
          <h2>From door to done in three steps</h2>
        </div>
        <div className="steps-grid">
        {steps.map((s, i) => (
          <motion.div
            key={s.title}
            className="step-card"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.15 }}
            whileHover={{ y: -6 }}
          >
            <div className="step-icon"><s.icon size={27} strokeWidth={2} /></div>
            <span className="step-number">0{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </motion.div>
        ))}
        </div>
      </section>
    </main>
  );
}