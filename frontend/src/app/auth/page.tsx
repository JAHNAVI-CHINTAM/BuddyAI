"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, Sparkles, User } from "lucide-react";
import { useApp } from "@/lib/app-context";

export default function AuthPage() {
  const router = useRouter();
  const { login, register, backendOnline } = useApp();

  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [preferredName, setPreferredName] = useState("");
  const [companionName, setCompanionName] = useState("Nova");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
        router.push("/home");
      } else {
        await register(
          email,
          username || email.split("@")[0],
          password,
          preferredName || "Friend",
          companionName || "Nova"
        );
        router.push("/onboarding");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen aura-bg text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-md glass-panel rounded-[2rem] p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 via-violet-500 to-amber-400 text-white shadow-aura">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="font-display text-2xl font-bold">
              Buddy<span className="text-gradient">AI</span>
            </span>
          </Link>
          <h1 className="font-display text-2xl font-bold pt-2">
            {mode === "register" ? "Create your companion world" : "Welcome back"}
          </h1>
          <p className="text-xs text-muted">
            {backendOnline
              ? "Secured with PBKDF2 password hashing & JWT sessions."
              : "API server offline — continuing seamlessly in local mode."}
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-full bg-black/10 dark:bg-white/5 p-1 text-xs font-semibold">
          <button
            onClick={() => setMode("register")}
            className={`rounded-full py-2 transition ${mode === "register" ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "text-muted"}`}
          >
            Sign Up
          </button>
          <button
            onClick={() => setMode("login")}
            className={`rounded-full py-2 transition ${mode === "login" ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "text-muted"}`}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field icon={Mail} label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />

          {mode === "register" && (
            <>
              <Field icon={User} label="Username" value={username} onChange={setUsername} placeholder="starlight_vibe" required />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Call me" value={preferredName} onChange={setPreferredName} placeholder="Your name" required />
                <Field label="Buddy's name" value={companionName} onChange={setCompanionName} placeholder="Nova" required />
              </div>
            </>
          )}

          <Field
            icon={Lock}
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="Minimum 8 characters"
            required
          />

          {error && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Preparing your world..." : mode === "register" ? "Create Account & Customize" : "Enter BuddyAI"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="text-center text-xs text-muted">
          Or{" "}
          <Link href="/onboarding" className="text-pink-400 font-semibold hover:underline">
            preview immediately without signing in
          </Link>
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  icon: Icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-muted">{label}</span>
      <div className="relative flex items-center">
        {Icon && <Icon className="absolute left-3.5 h-4 w-4 text-muted" />}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className={`w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 ${Icon ? "pl-10" : "px-4"} pr-4 py-2.5 text-sm outline-none focus:border-pink-500`}
        />
      </div>
    </label>
  );
}
