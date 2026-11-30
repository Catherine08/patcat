#!/usr/bin/env bash
set -uo pipefail

# 兼容 Finder 双击启动时的默认 PATH（补全 Homebrew / usr/local / nvm）
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
if [[ -d "$HOME/.nvm/versions/node" ]]; then
  LATEST_NVM="$(ls "$HOME/.nvm/versions/node" 2>/dev/null | sort -V | tail -n 1 || true)"
  [[ -n "$LATEST_NVM" ]] && export PATH="$HOME/.nvm/versions/node/$LATEST_NVM/bin:$PATH"
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

BACKEND_PID=""
cleanup() {
  if [[ -n "$BACKEND_PID" ]]; then
    echo ""
    echo "🛑 正在关闭 CatCat 后端服务..."
    kill "$BACKEND_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

fail_exit() {
  echo ""
  echo "❌ 启动未完成：$1"
  read -r -p "按回车键关闭窗口..."
  exit 1
}

echo "=================================================="
echo "  🐾 CatCat 养猫管家 · 一键启动（Mac 测试版）"
echo "=================================================="

# 1. 自动读取同目录 .env（容错去空格、去单双引号、忽略注释）
if [[ -f "$SCRIPT_DIR/.env" ]]; then
  echo "✔ 已加载本地 .env 配置"
  while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
    line="${raw_line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# || "$line" != *=* ]] && continue
    key="${line%%=*}"
    val="${line#*=}"
    key="$(printf '%s' "$key" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    val="$(printf '%s' "$val" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    val="${val#\"}"
    val="${val%\"}"
    val="${val#\'}"
    val="${val%\'}"
    [[ -n "$key" ]] && export "$key=$val"
  done < "$SCRIPT_DIR/.env"
fi

# 2. 若 .env 未手动指定代理，自动探测 macOS 系统代理（Clash / V2Ray / Surge 等）
if [[ -z "${HTTP_PROXY:-}" && -z "${HTTPS_PROXY:-}" ]]; then
  PROXY_INFO="$(scutil --proxy 2>/dev/null || true)"
  HTTP_ENABLED="$(printf '%s\n' "$PROXY_INFO" | awk '/HTTPEnable/{print $3; exit}')"
  HTTP_HOST="$(printf '%s\n' "$PROXY_INFO" | awk '/HTTPProxy/{print $3; exit}')"
  HTTP_PORT="$(printf '%s\n' "$PROXY_INFO" | awk '/HTTPPort/{print $3; exit}')"
  if [[ "$HTTP_ENABLED" == "1" && -n "$HTTP_HOST" && -n "$HTTP_PORT" ]]; then
    export HTTP_PROXY="http://${HTTP_HOST}:${HTTP_PORT}"
    export HTTPS_PROXY="http://${HTTP_HOST}:${HTTP_PORT}"
    echo "✔ 自动检测到 macOS 系统代理：${HTTPS_PROXY}"
  fi
fi

if [[ -n "${HTTP_PROXY:-}" || -n "${HTTPS_PROXY:-}" ]]; then
  PROXY_URL="${HTTPS_PROXY:-$HTTP_PROXY}"
  export HTTP_PROXY="$PROXY_URL"
  export HTTPS_PROXY="$PROXY_URL"
  export http_proxy="$PROXY_URL"
  export https_proxy="$PROXY_URL"
  export NODE_USE_ENV_PROXY=1
  export NO_PROXY="localhost,127.0.0.1,::1,192.168.0.0/16,10.0.0.0/8,172.16.0.0/12"
  export no_proxy="$NO_PROXY"
  echo "✔ 已为终端启用代理：$PROXY_URL"
fi

# 3. 检查基础环境与首次依赖安装
command -v python3 >/dev/null 2>&1 || fail_exit "未找到 python3，请先安装 Python 3"
command -v npx >/dev/null 2>&1 || fail_exit "未找到 Node.js / npx，请先安装 Node.js"

if ! python3 -c "import httpx, jsonschema" >/dev/null 2>&1; then
  echo "📦 首次运行：正在安装 Python 后端依赖..."
  pip3 install -r "$SCRIPT_DIR/backend/requirements.txt" || fail_exit "Python 依赖安装失败"
fi

if [[ ! -d "$SCRIPT_DIR/ios-app/node_modules" ]]; then
  echo "📦 首次运行：正在安装 Expo iOS 依赖..."
  (cd "$SCRIPT_DIR/ios-app" && npm install) || fail_exit "npm 依赖安装失败"
fi

# 4. 后台启动 Python 后端（监听 0.0.0.0:18888 供局域网手机连接，并核验确为 CatCat API）
CATCAT_PORT=18888
if curl -fsS --noproxy '*' "http://127.0.0.1:${CATCAT_PORT}/api/v1/health" 2>/dev/null | grep -q '"CatCat API"'; then
  echo "✔ ${CATCAT_PORT} 端口已有 CatCat 后端在运行，直接复用"
else
  echo "🚀 正在启动 CatCat 后端服务 (端口 ${CATCAT_PORT})..."
  python3 "$SCRIPT_DIR/run_demo.py" --host 0.0.0.0 --port "$CATCAT_PORT" > "$SCRIPT_DIR/.backend.log" 2>&1 &
  BACKEND_PID=$!
  BACKEND_READY=0
  for _ in 1 2 3 4 5; do
    sleep 1
    if curl -fsS --noproxy '*' "http://127.0.0.1:${CATCAT_PORT}/api/v1/health" 2>/dev/null | grep -q '"CatCat API"'; then
      BACKEND_READY=1
      break
    fi
  done
  if [[ "$BACKEND_READY" != "1" ]]; then
    echo "------ 后端启动日志 (.backend.log) ------"
    cat "$SCRIPT_DIR/.backend.log" || true
    echo "----------------------------------------"
    fail_exit "CatCat 后端未能成功监听 ${CATCAT_PORT} 端口，请查看上方日志"
  fi
  echo "✔ CatCat 后端健康检查通过！"
fi

LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "127.0.0.1")"
if [[ "$LAN_IP" != "127.0.0.1" && "$LAN_IP" != 198.18.* ]]; then
  export REACT_NATIVE_PACKAGER_HOSTNAME="$LAN_IP"
fi
echo "📡 本机局域网后端地址：http://${LAN_IP}:${CATCAT_PORT}"

# 5. 强制确认 Expo CLI 已登录（否则 iPhone Expo Go 会报 not signed in）
cd "$SCRIPT_DIR/ios-app"
echo "🔑 正在检查 Expo CLI 登录状态..."
EXPO_USER="$(npx expo whoami 2>/dev/null | tail -n 1 | tr -d '\r' || true)"

if [[ -z "$EXPO_USER" || "$EXPO_USER" == *"Not logged in"* || "$EXPO_USER" == *"Error"* ]]; then
  echo "⚠️  当前电脑端 Expo CLI 尚未登录（手机端已登录时，电脑端必须登录同一账号）。"
  if [[ -n "${EXPO_TOKEN:-}" ]]; then
    echo "⚠️  .env 中的 EXPO_TOKEN 校验未通过，临时清除并改用账号密码登录..."
    unset EXPO_TOKEN
  fi
  echo "👉 请在下方输入你的 Expo 用户名（如 catherine08）和你在 expo.dev 设置的密码："
  npx expo login || fail_exit "Expo 登录失败，请确认代理畅通且账号密码正确"
  EXPO_USER="$(npx expo whoami 2>/dev/null | tail -n 1 | tr -d '\r' || true)"
fi

if [[ -z "$EXPO_USER" || "$EXPO_USER" == *"Not logged in"* ]]; then
  fail_exit "Expo CLI 仍处于未登录状态，请检查网络代理后重试"
fi
echo "✔ Expo CLI 已登录账号：${EXPO_USER}"

echo ""
echo "📱 即将弹出二维码：请确保苹果手机与电脑在同一 Wi-Fi，且 Expo Go 已登录「${EXPO_USER}」"
echo "=================================================="
npx expo start || fail_exit "Expo 服务启动异常"
