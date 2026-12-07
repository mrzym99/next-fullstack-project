// src/components/layout/SiteHeader.tsx
import Link from "next/link";

import { auth } from "@/server/auth";
import UserMenu from "./UserMenu";

export default async function SiteHeader() {
  const session = await auth();

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="font-semibold">
          full-stack-project
        </Link>
        <nav className="flex items-center gap-4 text-sm text-muted-foreground">
          <Link href="/about" className="hover:text-foreground">
            关于
          </Link>
          {session?.user ? (
            <UserMenu user={session.user} />
          ) : (
            <Link href="/login" className="hover:text-foreground">
              登录
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
