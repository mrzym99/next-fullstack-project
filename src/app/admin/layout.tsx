// src/app/admin/layout.tsx
import { redirect } from "next/navigation";

import AdminShell from "@/components/layout/AdminShell";
import { getSessionUser } from "@/server/guard";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <AdminShell user={{ name: user.name ?? null, email: user.email ?? null, image: user.image ?? null }}>
      {children}
    </AdminShell>
  );
}
