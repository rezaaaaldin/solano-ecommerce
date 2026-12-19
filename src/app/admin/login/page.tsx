"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { SolanoMark } from "@/components/SolanoMark";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [liveHint, setLiveHint] = useState("");

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const controls = Array.from(form.querySelectorAll<HTMLInputElement>("input[data-error]"));
    for (const el of controls) {
      el.setAttribute("aria-invalid", "false");
    }

    const syncAria = (el: EventTarget | null) => {
      if (!(el instanceof HTMLInputElement)) return;
      const errId = el.dataset.error;
      const invalid = el.matches(":user-invalid") || el.classList.contains("user-invalid-fallback");
      el.setAttribute("aria-invalid", invalid ? "true" : "false");
      if (errId) {
        const baseDesc = el.dataset.baseDesc || "";
        const ids = baseDesc.split(/\s+/).filter(Boolean);
        if (invalid) ids.push(errId);
        if (ids.length > 0) el.setAttribute("aria-describedby", ids.join(" "));
        else el.removeAttribute("aria-describedby");
      }
    };

    const onBlur = (e: FocusEvent) => {
      if (e.target instanceof HTMLInputElement && !CSS.supports("selector(:user-invalid)")) {
        const ok = e.target.validity.valid;
        e.target.classList.toggle("user-invalid-fallback", !ok);
      }
      syncAria(e.target);
    };
    const onInput = (e: Event) => {
      if (e.target instanceof HTMLInputElement) {
        if (!CSS.supports("selector(:user-invalid)") && e.target.classList.contains("user-invalid-fallback")) {
          e.target.classList.toggle("user-invalid-fallback", !e.target.validity.valid);
        }
        syncAria(e.target);
      }
    };
    const onInvalid = (e: Event) => {
      if (e.target instanceof HTMLInputElement && !CSS.supports("selector(:user-invalid)")) {
        e.target.classList.add("user-invalid-fallback");
      }
      syncAria(e.target);
    };

    form.addEventListener("blur", onBlur, true);
    form.addEventListener("input", onInput);
    form.addEventListener("invalid", onInvalid, true);

    return () => {
      form.removeEventListener("blur", onBlur, true);
      form.removeEventListener("input", onInput);
      form.removeEventListener("invalid", onInvalid, true);
    };
  }, []);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setServerError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail.trim(), password: targetPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setServerError(data.error || "Gagal masuk ke portal admin.");
        setLoading(false);
        return;
      }

      const rawNext = searchParams.get("next") || "/admin";
      const safeNext =
        rawNext.startsWith("/admin") && !rawNext.startsWith("//") && rawNext !== "/admin/login"
          ? rawNext
          : "/admin";
      router.push(safeNext);
      router.refresh();
    } catch {
      setServerError("Koneksi ke server gagal. Coba beberapa saat lagi.");
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    await submitCredentials(email, password);
  }

  async function handleDemoFillAndLogin() {
    const demoEmail = "ops@solano.id";
    const demoPass = "solano2026";
    setEmail(demoEmail);
    setPassword(demoPass);
    setLiveHint("Kredensial Demo Ops diisi — masuk ke dashboard...");
    await submitCredentials(demoEmail, demoPass);
  }

  return (
    <main className="min-h-dvh solano-ops-hero relative flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Subtle architectural grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <section className="relative z-10 w-full max-w-md rounded-3xl border border-white/12 bg-[#141519]/90 backdrop-blur-2xl p-7 sm:p-8 shadow-[0_30px_80px_rgba(0,0,0,0.65)]">
        <div className="flex items-center justify-between gap-3 mb-7">
          <div className="flex items-center gap-3">
            <SolanoMark size={36} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  SOLANO
                </span>
                <span className="rounded-full bg-[#EA580C]/20 border border-[#EA580C]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-orange-300">
                  Ops Portal
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">Back-Office Internal Indonesia</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300">
            <Lock className="w-3 h-3 text-orange-400" />
            Terisolasi
          </span>
        </div>

        <div className="mb-6">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
            Masuk ke Live Operations
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">
            Pantau pesanan Nusantara, inbox tukar size, dan stok Drop 01 secara real-time.
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5"
          >
            <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="ops-email"
              className="block text-xs font-medium text-zinc-200 mb-1"
            >
              Email Operasional
            </label>
            <span id="ops-email-hint" className="block text-[11px] text-zinc-400 mb-1.5">
              Format: nama@solano.id
            </span>
            <input
              id="ops-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ops@solano.id"
              data-base-desc="ops-email-hint"
              data-error="ops-email-error"
              aria-describedby="ops-email-hint"
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 [&:is(:user-invalid,.user-invalid-fallback)]:!bg-[#2B1418] [&:is(:user-invalid,.user-invalid-fallback)]:!text-rose-100 [&:is(:user-invalid,.user-invalid-fallback)]:!border-rose-500 transition-colors"
            />
            <p id="ops-email-error" className="field-error !text-rose-400">
              Error: Masukkan email operasional yang valid (contoh: ops@solano.id).
            </p>
          </div>

          <div>
            <label
              htmlFor="ops-password"
              className="block text-xs font-medium text-zinc-200 mb-1"
            >
              Kata Sandi
            </label>
            <span id="ops-password-hint" className="block text-[11px] text-zinc-400 mb-1.5">
              Minimal 6 karakter akses internal ops
            </span>
            <div className="relative">
              <input
                id="ops-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="current-password"
                enterKeyHint="done"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                data-base-desc="ops-password-hint"
                data-error="ops-password-error"
                aria-describedby="ops-password-hint"
                className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-3.5 pr-11 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 [&:is(:user-invalid,.user-invalid-fallback)]:!bg-[#2B1418] [&:is(:user-invalid,.user-invalid-fallback)]:!text-rose-100 [&:is(:user-invalid,.user-invalid-fallback)]:!border-rose-500 transition-colors"
              />
              <p id="ops-password-error" className="field-error !text-rose-400">
                Error: Kata sandi wajib diisi minimal 6 karakter.
              </p>
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-2.5 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(234,88,12,0.35)] cursor-pointer transition-all"
          >
            {loading ? "Memverifikasi Sesi Ops..." : "Masuk ke Dashboard Ops"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
                Akses Demo Penguji
              </span>
              <span className="font-dot text-[11px] text-amber-300/90">ID • OPS</span>
            </div>
            <p className="text-xs text-zinc-300 mb-3 font-mono">
              ops@solano.id <span className="text-zinc-500">/</span> solano2026
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoFillAndLogin}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#141416] hover:bg-zinc-100 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors"
            >
              Gunakan Akun Demo Ops
            </button>
          </div>
        </div>

        <div aria-live="polite" className="visually-hidden">
          {liveHint}
        </div>
      </section>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh solano-ops-hero flex items-center justify-center text-sm text-zinc-400">
          Memuat Portal SOLANO Ops...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
