// src/app/(site)/login/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { auth, signIn } from "@/server/auth";

export const metadata: Metadata = { title: "登录" };

export default async function LoginPage() {
  // 已登录就不用再看登录页
  if (await auth()) redirect("/");

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 py-20 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">登录</h1>
        <p className="text-sm text-muted-foreground">用 GitHub 账号登录，不需要另设密码。</p>
      </div>

      <form
        action={async () => {
          "use server";
          await signIn("github", { redirectTo: "/" });
        }}
      >
        <Button type="submit" className="w-full">
          用 GitHub 登录
        </Button>
      </form>
    </div>
  );
}
