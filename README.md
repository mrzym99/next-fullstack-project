This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## 开始

需要在 .env 里配置数据库连接才能成功启动，数据库初始化、部署、迁移、注入数据脚本都有在 package.json 里写的有关命令，直接执行即可，最好跟着教程一步一步来实现，这样会清楚地知道每个命令的作用，下面是 package.json 里有关数据库操作的命令：

```bash
"postinstall": "prisma generate", // 生成本地的 prisma client 
"db:migrate": "prisma migrate dev", // 迁移数据
"db:deploy": "prisma migrate deploy", // 部署，一般是第一次连接数据库以后，需要对数据库进行初始化，或者在生产环境部署数据库时使用
"db:seed": "prisma db seed", // 注入初始化数据，一般用于初始化一些重要的默认数据
"db:studio": "prisma studio" // 打开数据库可视化界面
```

## 支持

如果此项目对你有帮助的话，希望能留下你的一个点赞

