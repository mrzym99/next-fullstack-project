// src/app/not-found.tsx
import Link from 'next/link'

import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-6xl font-semibold tracking-tight">404</p>
      <p className="text-muted-foreground">这个页面不存在，或者已经被删了。</p>
      <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
        回首页
      </Button>
    </div>
  )
}
