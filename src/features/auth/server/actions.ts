// src/features/auth/server/actions.ts
"use server";

import { signOut } from "@/server/auth";

// 客户端组件里的「退出」按钮要用它：
// @/server/auth 里有 PrismaAdapter（Node-only），不能被 "use client" 的文件直接 import
export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
