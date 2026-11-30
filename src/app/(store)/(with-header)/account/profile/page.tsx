import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { ProfileForm, PasswordForm } from "@/components/account/ProfileForm";

export const metadata: Metadata = { title: "Profile", robots: { index: false, follow: false } };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="space-y-12">
      <section>
        <h2 className="mb-5 font-serif text-xl">Profile information</h2>
        <ProfileForm name={user.name} phone={user.phone} email={user.email} />
      </section>
      <section className="border-t border-line pt-8">
        <h2 className="mb-5 font-serif text-xl">Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
