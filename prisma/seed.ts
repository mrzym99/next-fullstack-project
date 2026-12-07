// prisma/seed.ts
import "dotenv/config"; // tsx 直跑时没人帮你加载 .env
import { prisma } from "@/server/db";

const posts = [
  {
    slug: "hello-next",
    title: "第一篇：从空目录跑起来",
    excerpt: "create-next-app 之后先别急着写业务，把脚本和环境变量弄对。",
    content:
      "这一篇只做三件事：\n\n1. 建项目\n2. 改脚本\n3. 跑起来\n\n能打开 localhost:3000 就算成功。",
  },
  {
    slug: "routing-basics",
    title: "路由就是文件夹",
    excerpt: "page、layout、loading、error、route，五个文件名撑起 App Router。",
    content:
      "一个文件夹是一段 URL。\n\npage.tsx 是页面，layout.tsx 是外壳，[slug] 是动态段，() 是路由组，不进 URL。",
  },
  {
    slug: "server-components",
    title: "默认在服务器上渲染",
    excerpt: "Server Component 直接 await 数据，Client Component 才处理交互。",
    content:
      "页面默认是 Server Component。\n\n需要 useState、onClick、useEffect 时才在文件顶部加 \"use client\"。",
  },
];

async function main() {
  for (const post of posts) {
    // upsert：重复跑不报错、不产生重复数据
    await prisma.post.upsert({
      where: { slug: post.slug },
      create: { ...post, published: true, publishedAt: new Date() },
      update: { title: post.title, excerpt: post.excerpt, content: post.content },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
