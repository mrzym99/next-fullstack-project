// src/app/api/posts/route.ts
import { NextResponse } from "next/server";

import { getPosts } from "@/features/posts/server/query";

export async function GET() {
  return NextResponse.json({ data: await getPosts() });
}
