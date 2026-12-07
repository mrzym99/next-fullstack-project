// src/app/api/posts/route.ts
import { NextResponse } from "next/server";

import { posts } from "@/features/posts/data";

export async function GET() {
  return NextResponse.json({ data: posts });
}
