// src/types/next-auth.d.ts
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "USER";
    } & DefaultSession["user"];
  }

  // jwt 回调里的 user 参数是这个 User：不扩展它，`user.role` 过不了类型检查
  interface User {
    role: "ADMIN" | "USER";
  }
}
