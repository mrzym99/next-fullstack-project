// src/app/api/posts/route.ts
import { handle } from "@/server/api";
import { getPosts } from "@/features/posts/server/query";

export async function GET() {
  return handle(async () => getPosts());
}
