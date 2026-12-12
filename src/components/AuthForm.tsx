"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import PlutoLogo from "@/components/PlutoLogo";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";
  const urlError = searchParams.get("error");
  const { isConfigured } = getSupabaseConfig();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(urlError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isSignup = mode === "signup";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const supabase = createClient();
    if (!supabase) {
      router.push("/profile");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
            data: {
              full_name: displayName.trim() || email.split("@")[0],
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          router.push(nextPath.startsWith("/") ? nextPath : "/profile");
          router.refresh();
        } else {
          setSuccessMsg("Account created! Check your email to confirm.");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push(nextPath.startsWith("/") ? nextPath : "/profile");
        router.refresh();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mw-page-enter mx-auto flex min-h-[calc(100vh-14rem)] w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="apple-glass-elevated rounded-3xl p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="apple-glass-pill mb-3 flex h-12 w-12 items-center justify-center rounded-2xl">
            <PlutoLogo className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f8fafc]">
            {isSignup ? "Create your account" : "Welcome to Pluto"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-white/60">
            {isConfigured
              ? "Sync your library, playlists, and listening history."
              : "Your library & playlists work instantly on this device without signing in."}
          </p>
        </div>

        {!isConfigured ? (
          <div className="space-y-4 text-center">
            <Link
              href="/profile"
              className="mw-interactive apple-glass-cta flex h-11 w-full items-center justify-center rounded-full text-sm font-bold"
            >
              Open Your Profile &amp; Library
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignup && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="display-name"
                    className="block text-xs font-semibold text-white/65"
                  >
                    Display name
                  </label>
                  <div className="relative flex items-center">
                    <User className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-white/45" />
                    <input
                      id="display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="apple-glass-input h-11 w-full rounded-xl pl-10 pr-4 text-sm text-[#f8fafc] placeholder-white/35"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-white/65"
                >
                  Email address
                </label>
                <div className="relative flex items-center">
                  <Mail className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-white/45" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="apple-glass-input h-11 w-full rounded-xl pl-10 pr-4 text-sm text-[#f8fafc] placeholder-white/35"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-white/65"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-white/45" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="apple-glass-input h-11 w-full rounded-xl pl-10 pr-11 text-sm text-[#f8fafc] placeholder-white/35"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 z-10 rounded-lg p-1 text-white/50 hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mw-interactive apple-glass-cta flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold transition disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isSignup ? "Create account" : "Sign in"}</span>
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-white/55">
              {isSignup ? "Already have an account? " : "New to Pluto? "}
              <Link
                href={isSignup ? "/login" : "/signup"}
                className="font-semibold text-[#7dd3fc] hover:underline underline-offset-4"
              >
                {isSignup ? "Sign in" : "Create one"}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
