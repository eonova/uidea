# 上传 GitHub & 部署 Vercel 操作手册

> 仓库已帮你 `git init` 并完成首次提交，下面的命令在 **uidea 项目目录** 里执行即可。

## 一、上传到 GitHub

1. 打开 https://github.com/new 新建一个**空仓库**（名字随意，例如 `uidea`；不要勾选 “Add a README / .gitignore / license”）。
2. 在项目目录执行（把 URL 换成你刚建的仓库地址）：

```bash
git remote add origin https://github.com/<你的用户名>/uidea.git
git branch -M main
git push -u origin main
```

> 如果提示要登录：用 GitHub 账号 + Personal Access Token（在 GitHub → Settings → Developer settings → Tokens 生成，勾 `repo` 权限）作为密码。

## 二、部署到 Vercel（二选一）

### 方式 A — 连接 GitHub 自动部署（推荐）

1. 打开 https://vercel.com → **Add New… → Project**。
2. **Import** 你刚才推送的 `uidea` 仓库。
3. Vercel 会自动识别为 **Vite** 框架：
   - Build Command：`vite build`（或 `npm run build`）
   - Output Directory：`dist`
   - Install Command：`npm install`
4. 点 **Deploy**，等一两分钟即可拿到线上 URL。
5. 之后每次 `git push`，Vercel 会自动重新部署。

### 方式 B — Vercel CLI（不经过 GitHub 也行）

```bash
npm i -g vercel
cd uidea
vercel          # 首次会让你登录、确认项目设置，部署一个预览版
vercel --prod   # 部署到生产环境
```

## 三、部署后说明

- 应用调用 **DeepSeek API**，Key 保存在每个访问者**自己浏览器的 localStorage**，不会打包进代码。第一次打开点左下角 ⚙ 填入即可。
- ⚠️ DeepSeek 接口是浏览器直连。若线上出现 **CORS 跨域** 报错，需要加一层后端转发（例如用 Vercel Serverless Function 代理 `/api/deepseek`）。需要的话告诉我，我帮你加。

## 常用脚本

```bash
npm install      # 安装依赖
npm run dev      # 本地开发
npm run build    # 构建到 dist/
npm run preview  # 预览构建结果
npm run typecheck
```
