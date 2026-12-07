// src/app/(site)/about/page.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "关于",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">关于</h1>
      <p className="text-muted-foreground">
        这是一个从空目录开始搭的 Next.js 站点，用来把路由、数据库、登录、Server Action、邮件串一遍。
      </p>
    </article>
  );
}
