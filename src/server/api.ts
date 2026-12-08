// src/server/api.ts
import { NextResponse } from "next/server";
import { ApiError } from "./errors";


export async function handle<T>(fn: () => Promise<T>): Promise<NextResponse> {
  try {
    return NextResponse.json({ data: await fn() });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[api]", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
