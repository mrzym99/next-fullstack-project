// src/app/admin/posts/page.tsx
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAdminPosts } from "@/features/posts/server/query";
import PostActions from "@/features/posts/ui/PostActions";

export default async function AdminPostsPage() {
  const posts = await getAdminPosts();

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">文章</h1>
         <Button variant="outline" size="sm" render={<Link href="/admin/posts/new" />} nativeButton={false}>
          新建
        </Button>
      </div>

      {posts.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>还没有文章</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>标题</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>更新时间</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="font-medium">{post.title}</TableCell>
                <TableCell>
                  <Badge variant={post.published ? "default" : "secondary"}>
                    {post.published ? "已发布" : "草稿"}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(post.updatedAt).toLocaleString("zh-CN")}
                </TableCell>
                <TableCell className="text-right">
                  <PostActions id={post.id} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
