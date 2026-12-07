import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function Home() {
  return (
    <main className="flex flex-wrap items-center gap-3 p-8">
      <Button>默认</Button>
      <Button variant="outline">描边</Button>
      <Button variant="destructive">危险</Button>
      <Button nativeButton={false} render={<Link href="/about" />}>
        关于
      </Button>
    </main>
  )
}
