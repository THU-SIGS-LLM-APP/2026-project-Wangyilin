# arXiv 论文下载器

一个基于 Next.js 构建的 arXiv 论文检索与下载工具，帮助研究人员快速获取 LLM、CV 和 VLA 领域的最新研究论文。

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=flat-square&logo=tailwind-css)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma)

## ✨ 功能特性

- 🔍 **多领域检索** - 支持 LLM（大语言模型）、CV（计算机视觉）、VLA（视觉-语言-动作）三大热门研究领域
- 📅 **灵活的时间筛选** - 支持按最近 N 天或特定日期筛选论文
- ✅ **批量选择下载** - 一键全选/取消，批量下载选中的论文
- 💾 **自动缓存** - 已下载的论文自动记录，避免重复下载
- 🎨 **现代化界面** - 基于 shadcn/ui 的精美响应式设计
- 📱 **移动端适配** - 完美支持桌面和移动设备

## 🛠️ 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 16 (App Router) |
| 语言 | TypeScript 5 |
| 样式 | Tailwind CSS 4 + shadcn/ui |
| 数据库 | SQLite + Prisma ORM |
| 数据源 | arXiv API |

## 📦 安装

### 前置要求

- [Node.js](https://nodejs.org/) 18.x 或更高版本
- [Bun](https://bun.sh/)（推荐）或 npm

### 安装步骤

```bash
# 1. 解压项目（如果下载的是压缩包）
unzip arxiv-paper-downloader.zip -d arxiv-paper-downloader
cd arxiv-paper-downloader

# 2. 安装依赖
bun install
# 或使用 npm
npm install

# 3. 初始化数据库
bun run db:push
# 或
npm run db:push

# 4. 启动开发服务器
bun run dev
# 或
npm run dev
```

### 访问应用

打开浏览器访问：**http://localhost:3000**

## 📖 使用说明

### 1. 选择研究领域

在左侧面板选择你要检索的领域：

| 领域 | 说明 | 涵盖主题 |
|------|------|---------|
| **LLM** | 大语言模型 | Large Language Model、Instruction Tuning |
| **CV** | 计算机视觉 | Object Detection、Image Recognition |
| **VLA** | 视觉-语言-动作 | Vision-Language-Action、Robotic Transformer |

### 2. 设置时间范围

- **最近几天**：滑动选择 1-30 天内发布的论文
- **特定日期**：开启开关后可选择具体日期

### 3. 检索论文

点击「🔍 检索论文」按钮，系统将从 arXiv 获取符合条件的论文列表。

### 4. 选择并下载

- 点击论文卡片选择/取消选择
- 使用顶部复选框全选/取消全选
- 点击「⬇️ 下载选中论文」批量下载

> 💡 下载的论文会自动记录，下次检索时会自动过滤已下载的论文。

## 📁 项目结构

```
arxiv-paper-downloader/
├── src/
│   ├── app/
│   │   ├── page.tsx              # 主页面
│   │   ├── layout.tsx            # 布局组件
│   │   ├── globals.css           # 全局样式
│   │   └── api/
│   │       └── papers/
│   │           ├── search/route.ts   # 搜索 API
│   │           └── download/route.ts # 下载 API
│   ├── components/
│   │   └── ui/                   # shadcn/ui 组件
│   ├── lib/
│   │   ├── arxiv.ts              # arXiv 服务封装
│   │   ├── db.ts                 # 数据库连接
│   │   └── utils.ts              # 工具函数
│   └── hooks/                    # React Hooks
├── prisma/
│   └── schema.prisma             # 数据库模型定义
├── public/                       # 静态资源
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── .env                          # 环境变量
```

## 🔧 可用脚本

```bash
# 开发模式
bun run dev

# 代码检查
bun run lint

# 构建生产版本
bun run build

# 启动生产服务器
bun run start

# 数据库操作
bun run db:push      # 同步数据库结构
bun run db:generate  # 生成 Prisma Client
bun run db:migrate   # 创建迁移
bun run db:reset     # 重置数据库
```

## ⚙️ 环境变量

项目使用 SQLite 数据库，默认配置如下：

```env
DATABASE_URL="file:../db/custom.db"
```

如需修改数据库路径，请编辑 `.env` 文件。

## 🗃️ 数据库模型

### ProcessedPaper（已处理论文）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| arxivId | String | arXiv 论文 ID（唯一） |
| title | String | 论文标题 |
| downloadedAt | DateTime | 下载时间 |

### DownloadHistory（下载历史）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| category | String | 领域分类 |
| paperCount | Int | 下载数量 |
| downloadedAt | DateTime | 下载时间 |

## ❓ 常见问题

### 端口被占用怎么办？

```bash
# 使用其他端口启动
bun run dev -- -p 3001
```

### 为什么搜索不到论文？

1. 检查网络连接，确保能访问 arXiv API
2. 尝试扩大时间范围（如最近 30 天）
3. 检查控制台是否有错误信息

### 如何清除已下载记录？

删除 `db/custom.db` 文件后重新运行 `bun run db:push`

### npm install 速度慢？

推荐使用 Bun：
```bash
bun install
```

或使用国内镜像：
```bash
npm config set registry https://registry.npmmirror.com
```

## 📄 许可证

MIT License

## 🙏 致谢

- [arXiv](https://arxiv.org/) - 开放学术论文平台
- [Next.js](https://nextjs.org/) - React 框架
- [shadcn/ui](https://ui.shadcn.com/) - UI 组件库
- [Prisma](https://www.prisma.io/) - 数据库 ORM
