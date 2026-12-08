// src/server/guard.ts
import { cache } from "react";

import { auth } from "@/server/auth";
import { Errors } from "./errors";
import { prisma } from "./db";

// cache()：同一次请求里多处调用只跑一次 auth()
export const getSessionUser = cache(async () => {
  const session = await auth();
  return session?.user ?? null;
});

export const getAdminUser = cache(async () => {
  const user = await getSessionUser();
  if (!user?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  });
  return dbUser?.role === "ADMIN" ? user : null;
});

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

