// src/app/admin/posts/layout.tsx
import { redirect } from "next/navigation";

import { getAdminUser } from "@/server/guard";

// /admin 的 layout 只拦「没登录」，文章管理再拦一道「不是管理员」
export default async function AdminPostsLayout({ children }: { children: React.ReactNode }) {
  if (!(await getAdminUser())) redirect("/");

  return <>{children}</>;
}
