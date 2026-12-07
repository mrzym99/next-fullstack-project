// src/server/guard.ts
import { cache } from "react";

import { auth } from "@/server/auth";
import { Errors } from "./error";

// cache()：同一次请求里多处调用只跑一次 auth()
export const getSessionUser = cache(async () => {
  const session = await auth();
  return session?.user ?? null;
});

// src/server/guard.ts（只改两处 throw）
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw Errors.unauthorized();
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw Errors.forbidden();
  return user;
}

