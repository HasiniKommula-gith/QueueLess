"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    const { error } =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setErr(error.message);
    router.push("/dashboard");
  }

  return (
    <main className="auth-page">
      <motion.section
        className="auth-brand-panel"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="auth-brand">Queue<span>Less</span></div>
        <div>
          <span className="auth-kicker">The smarter waiting room</span>
          <h2>Keep every customer moving.</h2>
          <p>Manage your queue, call customers, and see the full picture from one calm workspace.</p>
        </div>
      </motion.section>
      <motion.form
        onSubmit={submit}
        className="auth-form"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <span className="auth-kicker">{mode === "signin" ? "Welcome back" : "Get started"}</span>
        <h1>{mode === "signin" ? "Sign in to your workspace" : "Create your account"}</h1>
        <label>
          Email address
          <input
            className="input"
            type="email"
            placeholder="you@company.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            className="input"
            type="password"
            placeholder="At least 6 characters"
            minLength={6}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <AnimatePresence>
          {err && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0 }}
              style={{ color: "#dc2626" }}
              className="text-sm"
            >
              {err}
            </motion.p>
          )}
        </AnimatePresence>
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
        <button
          type="button"
          className="auth-switch"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        >
          {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </motion.form>
    </main>
  );
}