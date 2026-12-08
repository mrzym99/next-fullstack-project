# 从零做一个 Next.js 站点：能展示、能登录、能写库、会发邮件

这是一套**施工顺序**，不是技术概览。每章做完都有一个能亲手验证的结果，验证不过就别往下走——后面的章节都建立在前面的产物上。

源码 github 仓库地址: https://github.com/mrzym99/next-fullstack-project

## 路线

| 章  | 这一章做完你拥有                                        | 新东西                                          |
| --- | ------------------------------------------------------- | ----------------------------------------------- |
| 01  | `localhost:3000` 能打开，脚本和 env 习惯就位            | create-next-app、`next typegen`                 |
| 02  | 页面里能放 shadcn 的按钮、卡片、输入框                  | shadcn CLI、Base UI、Tailwind 4 变量            |
| 03  | 首页有页头、文章卡片网格、页脚（数据先写死）            | Server Component、嵌套 layout、Tailwind 布局    |
| 04  | 详情页/关于页/404/loading/error 都能看到，有个 JSON 接口 | 文件路由、`[slug]`、`route.ts`                   |
| 05  | 文章从线上 Prisma Postgres 读，`db:seed` 灌三条数据     | Prisma Postgres、Prisma 7、migrate、adapter     |
| 06  | 走 GitHub OAuth 登录，页面里能拿到当前用户              | next-auth 5、PrismaAdapter、JWT 会话            |
| 07  | 登录后能在详情页留言；校验、权限、异常都有交代          | `"use server"`、`useActionState`、zod、ApiError |
| 08  | 新留言发邮件通知站长，用 QQ SMTP                   | nodemailer、`after()`、Zoho/Resend 对比         |
| 09  | 后台有侧边栏菜单、主题切换、退出，移动端抽屉            | shadcn Sidebar、next-themes、render prop      |
| 10  | `/admin` 里对文章增删改查，表单用 TanStack Form + shadcn 搭 | 管理员守卫、TanStack Form、Field/Table/Dialog、P2002/P2025 |
| 11  | 站点上线：Vercel 部署、生产环境变量、迁移与回调地址     | Vercel、环境变量、OAuth 回调、`db:deploy`     |

## 每章的结构

```
目标        这一步做完是什么样
前置        依赖上一章的哪些文件/环境
步骤 1..N   命令 / 完整文件内容 / 为什么这么写
✅ 验证      跑什么、看到什么才算过
小结        该记住的 3~5 条
```

文件内容一律给**完整版本**，覆盖同名文件即可；不是 diff。

## 约定

- 项目名统一叫 `full-stack-project`，所有命令在项目根目录执行，包管理器用 **pnpm**。
- 命令只有 `pnpm` / `node` / `docker` 三类，**任何终端都能直接复制执行**（PowerShell、CMD、bash 均可）；建目录、删文件这类操作直接用文字说明，在编辑器里做；HTTP 验证用浏览器打开 URL，不依赖 curl。
- Node 22+，pnpm 10+。
- 文中的中文文案随手可以换，不影响逻辑。
- 每一章的「✅ 验证」必须过；过不了先看该章的「常见报错」。

## 版本

| 包          | 版本          | 说明                                    |
| ----------- | ------------- | --------------------------------------- |
| next        | 16.5.0        | App Router + Turbopack                  |
| react       | 19.3.1        | Server Components / `useActionState`    |
| tailwindcss | 4.3           | 没有 `tailwind.config.js`，主题在 CSS 里 |
| prisma      | 7.10          | 新生成器 `prisma-client` + driver adapter |
| next-auth   | 5.0.0-beta.32 | 配置方式与 v4 差别很大，别抄旧教程      |
| zod         | 4.x           | 校验                                     |
| nodemailer  | 10.x          | SMTP                                     |

## 目录约定（第 3 章开始生效）

```
src/
├─ app/         路由。只放 page/layout/loading/error/route，不写业务
├─ features/    业务切片。posts、comments… 一个功能一个目录
├─ components/  跨功能复用的组件（ui/ 是 shadcn 生成的）
├─ server/      基础设施：db、auth、mail、errors
└─ lib/         与业务无关的纯函数
```

规则一句话：**`app/` 负责路由和拼装，业务在 `features/`。**