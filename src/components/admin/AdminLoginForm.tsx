"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validations";
import { inputClass, labelClass, Field } from "@/components/ui";
import type { z } from "zod";

export function AdminLoginForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setLoading(true);
    setFormError("");
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Sign in failed.");
      toast.success("Welcome back.");
      router.push("/admin/dashboard");
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field label="Email address" htmlFor="admin-email" error={errors.email?.message}>
        <div className="relative">
          <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            className={`${inputClass} border-ink/20 bg-white pl-9`}
            {...register("email")}
          />
        </div>
      </Field>

      <div>
        <label htmlFor="admin-password" className={labelClass}>Password</label>
        <div className="relative">
          <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className={`${inputClass} border-ink/20 bg-white pl-9 pr-10`}
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
          >
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
        {errors.password?.message ? <p className="mt-1 text-[11px] text-red-700">{errors.password.message}</p> : null}
      </div>

      {formError ? (
        <p role="alert" className="border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800">
          {formError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-[12.5px] font-medium uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-brown-dark disabled:opacity-60"
      >
        {loading ? <><Loader2 size={15} className="animate-spin" /> Signing in…</> : "Sign in to dashboard"}
      </button>
      <p className="text-center text-[10.5px] leading-relaxed text-muted">
        Sessions expire after 8 hours. Contact the Super Admin if you need access.
      </p>
    </form>
  );
}
