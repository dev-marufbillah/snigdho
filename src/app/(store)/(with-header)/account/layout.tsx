import { AccountNav } from "@/components/account/AccountNav";
import { requireCustomer } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomer();

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <header className="mb-10 border-b border-line pb-6">
        <p className="eyebrow text-brown">My account</p>
        <h1 className="mt-2 font-serif text-[clamp(1.7rem,3.6vw,2.4rem)]">{user.name}</h1>
        <p className="mt-1 text-[12.5px] text-muted">{user.email}</p>
      </header>
      <div className="grid gap-10 lg:grid-cols-[200px_1fr]">
        <aside>
          <AccountNav />
        </aside>
        <div>{children}</div>
      </div>
    </div>
  );
}
