"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, inputClass, Button } from "@/components/ui";
import { profileSchema, changePasswordSchema } from "@/lib/validations";
import type { z } from "zod";

export function ProfileForm({ name, phone, email }: { name: string; phone?: string; email: string }) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name, phone: phone ?? "" },
  });

  async function onSubmit(values: z.infer<typeof profileSchema>) {
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not update profile.");
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <Field label="Full name" htmlFor="profile-name" error={errors.name?.message}>
        <input id="profile-name" className={inputClass} {...register("name")} />
      </Field>
      <Field label="Email" htmlFor="profile-email" hint="Contact us to change your email.">
        <input id="profile-email" value={email} disabled className={`${inputClass} opacity-60`} />
      </Field>
      <Field label="Phone" htmlFor="profile-phone" error={errors.phone?.message}>
        <input id="profile-phone" className={inputClass} inputMode="tel" {...register("phone")} />
      </Field>
      <Button type="submit" disabled={saving}>
        {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : "Save changes"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
  });

  async function onSubmit(values: z.infer<typeof changePasswordSchema>) {
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not update password.");
      toast.success("Password updated.");
      reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <Field label="Current password" htmlFor="currentPassword" error={errors.currentPassword?.message}>
        <input id="currentPassword" type="password" autoComplete="current-password" className={inputClass} {...register("currentPassword")} />
      </Field>
      <Field label="New password" htmlFor="newPassword" error={errors.newPassword?.message} hint="At least 8 characters with a letter and a number.">
        <input id="newPassword" type="password" autoComplete="new-password" className={inputClass} {...register("newPassword")} />
      </Field>
      <Button type="submit" disabled={saving} variant="outline">
        {saving ? <><Loader2 size={15} className="animate-spin" /> Updating…</> : "Update password"}
      </Button>
    </form>
  );
}
