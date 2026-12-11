"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, inputClass, Button } from "@/components/ui";
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validations";
import type { z } from "zod";

function useSubmit<T extends Record<string, unknown>>(
  endpoint: string,
  onSuccess: (data: unknown) => void,
) {
  const [loading, setLoading] = useState(false);
  const submit = async (values: T) => {
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok: boolean; data?: unknown; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Something went wrong.");
      onSuccess(json.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };
  return { submit, loading };
}

/* ────────────────────────────── Login ────────────────────────────── */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  /* In-site paths only — `?next=//evil.tld` must never leave the shop. */
  const rawNext = params.get("next") || "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });
  const { submit, loading } = useSubmit<z.infer<typeof loginSchema>>("/api/auth/login", () => {
    toast.success("Welcome back.");
    router.push(next);
    router.refresh();
  });

  return (
    <form onSubmit={handleSubmit((v) => submit(v))} className="space-y-4">
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={inputClass} {...register("email")} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message}>
        <input id="password" type="password" autoComplete="current-password" className={inputClass} {...register("password")} />
      </Field>
      <div className="flex items-center justify-between text-[11.5px]">
        <Link href="/forgot-password" className="text-brown underline-offset-2 hover:underline">
          Forgot password?
        </Link>
        <Link href="/register" className="text-muted hover:text-ink">
          Create an account
        </Link>
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Signing in…</> : "Sign In"}
      </Button>
    </form>
  );
}

/* ────────────────────────────── Register ────────────────────────────── */
export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  /* In-site paths only — `?next=//evil.tld` must never leave the shop. */
  const rawNext = params.get("next") || "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });
  const { submit, loading } = useSubmit<z.infer<typeof registerSchema>>("/api/auth/register", () => {
    toast.success("Your account is ready.");
    router.push(next);
    router.refresh();
  });

  return (
    <form onSubmit={handleSubmit((v) => submit(v))} className="space-y-4">
      <Field label="Full name" htmlFor="name" error={errors.name?.message}>
        <input id="name" autoComplete="name" className={inputClass} {...register("name")} />
      </Field>
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={inputClass} {...register("email")} />
      </Field>
      <Field label="Phone (optional)" htmlFor="phone" error={errors.phone?.message} hint="Used for delivery updates only.">
        <input id="phone" inputMode="tel" placeholder="01XXXXXXXXX" className={inputClass} {...register("phone")} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters with a letter and a number.">
        <input id="password" type="password" autoComplete="new-password" className={inputClass} {...register("password")} />
      </Field>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Creating account…</> : "Create Account"}
      </Button>
      <p className="text-center text-[11.5px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-brown hover:underline">Sign in</Link>
      </p>
    </form>
  );
}

/* ────────────────────────────── Forgot password ────────────────────────────── */
export function ForgotPasswordForm() {
  const [sent, setSent] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
  });
  const { submit, loading } = useSubmit<z.infer<typeof forgotPasswordSchema>>(
    "/api/auth/forgot-password",
    (data) => {
      const payload = data as { message?: string; devResetUrl?: string };
      setSent(payload.devResetUrl ?? "sent");
      toast.success(payload.message ?? "Check your email for the reset link.");
    },
  );

  return (
    <form onSubmit={handleSubmit((v) => submit(v))} className="space-y-4">
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={inputClass} {...register("email")} />
      </Field>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : "Send Reset Link"}
      </Button>
      {sent ? (
        <div className="border border-line bg-white/60 p-3 text-[11.5px] leading-relaxed text-ink-soft">
          If an account exists we have sent a reset link.
          {sent !== "sent" ? (
            <>
              {" "}
              <span className="block text-muted">Development mode — use this link:</span>
              <Link href={sent.replace(/^https?:\/\/[^/]+/, "")} className="break-all text-brown underline">
                {sent}
              </Link>
            </>
          ) : null}
        </div>
      ) : null}
      <p className="text-center text-[11.5px] text-muted">
        <Link href="/login" className="hover:text-ink">Back to sign in</Link>
      </p>
    </form>
  );
}

/* ────────────────────────────── Reset password ────────────────────────────── */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });
  const { submit, loading } = useSubmit<z.infer<typeof resetPasswordSchema>>(
    "/api/auth/reset-password",
    () => {
      toast.success("Password updated. Please sign in.");
      router.push("/login");
    },
  );

  return (
    <form onSubmit={handleSubmit((v) => submit(v))} className="space-y-4">
      <input type="hidden" {...register("token")} />
      <Field label="New password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters with a letter and a number.">
        <input id="password" type="password" autoComplete="new-password" className={inputClass} {...register("password")} />
      </Field>
      {errors.token?.message ? <p className="text-[11px] text-red-700">{errors.token.message}</p> : null}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Updating…</> : "Update Password"}
      </Button>
    </form>
  );
}
