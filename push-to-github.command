#!/usr/bin/env bash
# 双击此文件，或在终端执行：bash push-to-github.command
# 作用：用 GitHub CLI 创建远程仓库并把代码推送上去。
set -e
cd "$(dirname "$0")"

REPO_NAME="${1:-uidea}"
VISIBILITY="${2:-public}"   # public 或 private

echo "============================================"
echo "  上传 $REPO_NAME 到 GitHub（$VISIBILITY）"
echo "============================================"

# 1. 检查 gh
if ! command -v gh >/dev/null 2>&1; then
  echo "✗ 未检测到 GitHub CLI (gh)。"
  echo "  请先安装： brew install gh"
  echo "  （没有 Homebrew 就到 https://cli.github.com 下载安装）"
  read -n 1 -s -r -p "安装后再次双击本脚本。按任意键退出…"; echo
  exit 1
fi
echo "✓ 已安装 gh：$(gh --version | head -1)"

# 2. 检查登录
if ! gh auth status >/dev/null 2>&1; then
  echo "→ 还未登录 GitHub，开始登录（按提示在浏览器完成）…"
  gh auth login
fi
echo "✓ 已登录 GitHub：$(gh api user --jq .login 2>/dev/null)"

# 3. 确保 git 仓库存在且有提交
if [ ! -d .git ]; then
  git init -q
fi
git add -A
git commit -q -m "update" 2>/dev/null || true
git branch -M main

# 4. 创建并推送（已有 origin 则直接推送）
if git remote get-url origin >/dev/null 2>&1; then
  echo "→ 检测到已有 origin，直接推送…"
  git push -u origin main
else
  echo "→ 创建远程仓库并推送…"
  gh repo create "$REPO_NAME" --"$VISIBILITY" --source=. --remote=origin --push
fi

echo ""
echo "✅ 完成！仓库地址："
gh repo view --json url --jq .url 2>/dev/null || true
echo "→ 正在浏览器中打开仓库…"
gh repo view --web 2>/dev/null || true

read -n 1 -s -r -p "按任意键关闭…"; echo
