"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Eye, EyeOff, LogOut, MapPin, Package, ShoppingBag, Sparkles, UserCheck } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { useFormAriaSync } from "@/components/storefront/formAria";
import { findCityById, INDONESIA_CITIES } from "@/lib/indonesia-cities";

export default function AccountPage() {
  const { customer, customerLoading, refreshCustomer } = useCart();

  const [mode, setMode] = useState<"login" | "register">("login");
  const formRef = useRef<HTMLFormElement>(null);
  useFormAriaSync(formRef, mode);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regCityId, setRegCityId] = useState("jaksel");
  const [showRegPw, setShowRegPw] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fillDemoCustomer = () => {
    setMode("login");
    setErrorMsg(null);
    setLoginEmail("nabila@contoh.id");
    setLoginPassword("solano123");
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      form.querySelector<HTMLElement>(":invalid")?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Email atau kata sandi salah.");
        return;
      }
      await refreshCustomer();
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      form.querySelector<HTMLElement>(":invalid")?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          phone: regPhone.trim() || undefined,
          cityId: regCityId || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mendaftarkan akun.");
        return;
      }
      await refreshCustomer();
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    try {
      await fetch("/api/auth/customer/logout", { method: "POST" });
      await refreshCustomer();
    } finally {
      setSubmitting(false);
    }
  };

  if (customerLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-white/[0.08] bg-[#0D0D11] p-8 text-center text-sm text-zinc-400">
          Memuat profil akun...
        </div>
      </div>
    );
  }

  if (customer) {
    const cityInfo = customer.cityId ? findCityById(customer.cityId) : null;
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6 text-[#F4F2EE]">
        <div className="rounded-3xl border border-white/[0.09] bg-[#0D0D11] p-7">
          <div className="flex flex-col gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EA580C] font-display text-xl font-bold text-white">
                {customer.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#EA580C]">
                  MEMBER SOLANO
                </span>
                <h1 className="font-display text-2xl font-medium text-[#F4F2EE]">
                  {customer.name}
                </h1>
                <p className="text-xs text-zinc-400">{customer.email}</p>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleLogout}
              className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-rose-400 hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.07] bg-[#131318] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                Nomor Telepon
              </p>
              <p className="mt-1 text-sm font-medium text-[#F4F2EE]">
                {customer.phone || "Belum diatur"}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-[#131318] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                Kota Pengiriman Utama
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#F4F2EE]">
                <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                {cityInfo ? `${cityInfo.city}, ${cityInfo.province}` : "Belum diatur"}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Link
              href="/orders"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#F4F2EE] px-4 py-3 text-xs font-semibold text-[#070709] hover:bg-[#EA580C] hover:text-white transition-colors"
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              Pesanan Saya
            </Link>
            <Link
              href="/try-on"
              className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-xs font-medium text-[#F4F2EE] hover:border-[#EA580C] hover:text-orange-300 transition-colors"
            >
              <Sparkles className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              Try-On Studio
            </Link>
            <Link
              href="/shop"
              className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-xs font-medium text-[#F4F2EE] hover:border-white/35 transition-colors"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Belanja Drop 01
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-md px-4 py-14 sm:px-6 text-[#F4F2EE]">
      <div className="rounded-3xl border border-white/[0.1] bg-[#0D0D11] p-7 shadow-[0_30px_90px_rgba(0,0,0,0.7)] space-y-6">
        <div className="text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#EA580C]">
            AKUN PELANGGAN
          </span>
          <h1 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#F4F2EE]">
            {mode === "login" ? "Masuk ke SOLANO" : "Daftar Akun Baru"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Simpan alamat pengiriman dan pantau seluruh pesananmu secara otomatis.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-full border border-white/[0.08] bg-[#070709] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
            }}
            className={`rounded-full py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setErrorMsg(null);
            }}
            className={`rounded-full py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === "register"
                ? "bg-[#F4F2EE] text-[#070709] font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {mode === "login" ? (
          <form ref={formRef} onSubmit={handleLogin} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-zinc-200">
                Email <span aria-hidden="true">*</span>
              </label>
              <span id="login-email-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Format: nama@domain.id
              </span>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                aria-describedby="login-email-hint"
                data-error="login-email-error"
                placeholder="nabila@contoh.id"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
              <div id="login-email-error" className="field-error">
                <span role="img" aria-label="Error">
                  !
                </span>{" "}
                Masukkan alamat email yang valid.
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-zinc-200">
                Kata Sandi <span aria-hidden="true">*</span>
              </label>
              <span id="login-pw-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Gunakan kata sandi akun SOLANO Anda.
              </span>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  name="password"
                  type={showLoginPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  aria-describedby="login-pw-hint"
                  data-error="login-pw-error"
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/12 bg-[#070709] py-2.5 pl-3.5 pr-10 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
                />
                <div id="login-pw-error" className="field-error">
                  <span role="img" aria-label="Error">
                    !
                  </span>{" "}
                  Kata sandi wajib diisi.
                </div>
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  aria-label={showLoginPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-2.5 top-2.5 rounded-lg p-1 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showLoginPw ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {errorMsg}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#F4F2EE] py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Memproses..." : "Masuk"}
            </button>

            {/* Subtle 1-click Demo Customer Fill */}
            <div className="border-t border-white/[0.07] pt-4 text-center">
              <button
                type="button"
                onClick={fillDemoCustomer}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-[#EA580C] hover:text-orange-300 cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                Isi Akun Demo Pelanggan (Nabila)
              </button>
            </div>
          </form>
        ) : (
          <form ref={formRef} onSubmit={handleRegister} noValidate className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-zinc-200">
                Nama Lengkap <span aria-hidden="true">*</span>
              </label>
              <span id="reg-name-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Nama yang digunakan pada label paket pesanan.
              </span>
              <input
                id="reg-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                aria-describedby="reg-name-hint"
                data-error="reg-name-error"
                placeholder="Nama lengkap Anda"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
              <div id="reg-name-error" className="field-error">
                <span role="img" aria-label="Error">
                  !
                </span>{" "}
                Nama lengkap wajib diisi.
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-zinc-200">
                Email <span aria-hidden="true">*</span>
              </label>
              <span id="reg-email-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Format: nama@domain.id
              </span>
              <input
                id="reg-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                aria-describedby="reg-email-hint"
                data-error="reg-email-error"
                placeholder="anda@contoh.id"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
              />
              <div id="reg-email-error" className="field-error">
                <span role="img" aria-label="Error">
                  !
                </span>{" "}
                Masukkan alamat email yang valid.
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-zinc-200">
                  No. Telepon
                </label>
                <span id="reg-phone-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                  Opsional (08xx-xxxx-xxxx)
                </span>
                <input
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  aria-describedby="reg-phone-hint"
                  placeholder="0812-xxxx-xxxx"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-city" className="block text-xs font-semibold text-zinc-200">
                  Kota Domisili
                </label>
                <span id="reg-city-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                  Untuk isi otomatis saat checkout
                </span>
                <select
                  id="reg-city"
                  name="cityId"
                  value={regCityId}
                  onChange={(e) => setRegCityId(e.target.value)}
                  aria-describedby="reg-city-hint"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#070709] px-3 py-2.5 text-sm text-[#F4F2EE] focus:border-[#EA580C] focus:outline-none cursor-pointer"
                >
                  {INDONESIA_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-zinc-200">
                Kata Sandi Baru <span aria-hidden="true">*</span>
              </label>
              <span id="reg-pw-hint" className="mt-0.5 block text-[11px] text-zinc-500">
                Minimal 6 karakter, disarankan kombinasi huruf dan angka.
              </span>
              <div className="relative mt-1.5">
                <input
                  id="reg-password"
                  name="newPassword"
                  type={showRegPw ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  aria-describedby="reg-pw-hint"
                  data-error="reg-pw-error"
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-white/12 bg-[#070709] py-2.5 pl-3.5 pr-10 text-sm text-[#F4F2EE] placeholder:text-zinc-500 focus:border-[#EA580C] focus:outline-none"
                />
                <div id="reg-pw-error" className="field-error">
                  <span role="img" aria-label="Error">
                    !
                  </span>{" "}
                  Kata sandi minimal 6 karakter.
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegPw((v) => !v)}
                  aria-label={showRegPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-2.5 top-2.5 rounded-lg p-1 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showRegPw ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {errorMsg}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#F4F2EE] py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#EA580C] hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Mendaftarkan..." : "Buat Akun"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
