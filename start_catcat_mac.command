#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "=================================================="
echo "  🐾 CatCat 养猫管家 · 一键启动（Mac 测试版）"
echo "=================================================="

# 1. 自动读取同目录 .env（含 EXPO_TOKEN、代理、多模态 API Key）
if [[ -f "$SCRIPT_DIR/.env" ]]; then
  echo "✔ 已加载本地 .env 配置"
  while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
    line="${raw_line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# || "$line" != *=* ]] && continue
    key="${line%%=*}"
    val="${line#*=}"
    key="$(echo "$key" | xargs)"
    val="${val#\"}"
    val="${val%\"}"
    val="${val#\'}"
    val="${val%\'}"
    [[ -n "$key" ]] && export "$key=$val"
  done < "$SCRIPT_DIR/.env"
else
  echo "ℹ️  未找到 .env，如需配置 EXPO_TOKEN / 代理 / GEMINI_API_KEY，请复制 .env.example 为 .env"
fi

if [[ -n "${HTTP_PROXY:-}" || -n "${HTTPS_PROXY:-}" ]]; then
  export NODE_USE_ENV_PROXY=1
  echo "✔ 已启用终端代理：${HTTPS_PROXY:-$HTTP_PROXY}"
fi

# 2. 首次自动安装缺失依赖
if ! python3 -c "import httpx, jsonschema" >/dev/null 2>&1; then
  echo "📦 首次运行：正在安装 Python 后端依赖..."
  pip3 install -r "$SCRIPT_DIR/backend/requirements.txt"
fi

if [[ ! -d "$SCRIPT_DIR/ios-app/node_modules" ]]; then
  echo "📦 首次运行：正在安装 Expo iOS 依赖..."
  (cd "$SCRIPT_DIR/ios-app" && npm install)
fi

# 3. 后台启动 Python 后端（监听 0.0.0.0:8888 供局域网手机连接）
BACKEND_PID=""
cleanup() {
  if [[ -n "$BACKEND_PID" ]]; then
    echo ""
    echo "🛑 正在关闭 CatCat 后端服务..."
    kill "$BACKEND_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if lsof -iTCP:8888 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "✔ 8888 端口已有 CatCat 后端在运行，直接复用"
else
  echo "🚀 正在启动 CatCat 后端服务 (端口 8888)..."
  python3 "$SCRIPT_DIR/run_demo.py" --host 0.0.0.0 --port 8888 > "$SCRIPT_DIR/.backend.log" 2>&1 &
  BACKEND_PID=$!
  sleep 1
fi

LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "127.0.0.1")"
echo "📡 本机局域网后端地址：http://${LAN_IP}:8888"

# 4. 校验 Expo 登录并启动二维码服务
cd "$SCRIPT_DIR/ios-app"
if [[ -n "${EXPO_TOKEN:-}" ]]; then
  echo "🔑 正在校验 EXPO_TOKEN 登录状态..."
  npx expo whoami || true
fi

echo ""
echo "📱 即将弹出二维码：请确保苹果手机与电脑在同一 Wi-Fi，且 Expo Go 已登录同一账号"
echo "=================================================="
npx expo start
