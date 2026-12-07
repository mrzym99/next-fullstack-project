// src/app/(site)/error.tsx
"use client";

import { Button } from "@/components/ui/button";

export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <h2 className="text-xl font-semibold">页面出错了</h2>
      <p className="text-sm text-muted-foreground">{error.message || "未知错误"}</p>
      <Button onClick={reset}>重试</Button>
    </div>
  );
}
