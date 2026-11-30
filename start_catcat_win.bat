@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

cd /d "%~dp0"

echo ==================================================
echo   CatCat 养猫管家 · 一键启动（Windows 测试版）
echo ==================================================

REM 1. 自动读取同目录 .env（含 EXPO_TOKEN、代理、多模态 API Key）
if exist ".env" (
  echo [OK] 已加载本地 .env 配置
  for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
    set "K=%%A"
    set "V=%%B"
    if not "!K!"=="" (
      set "V=!V:"=!"
      set "!K!=!V!"
    )
  )
) else (
  echo [提示] 未找到 .env，如需配置 EXPO_TOKEN / 代理 / GEMINI_API_KEY，请复制 .env.example 为 .env
)

if defined HTTPS_PROXY set "NODE_USE_ENV_PROXY=1"
if defined HTTP_PROXY set "NODE_USE_ENV_PROXY=1"
if defined NODE_USE_ENV_PROXY echo [OK] 已启用终端代理：%HTTPS_PROXY%

REM 2. 首次自动安装缺失依赖
python -c "import httpx, jsonschema" >nul 2>&1
if errorlevel 1 (
  echo [安装] 首次运行：正在安装 Python 后端依赖...
  pip install -r backend\requirements.txt
)

if not exist "ios-app\node_modules" (
  echo [安装] 首次运行：正在安装 Expo iOS 依赖...
  pushd ios-app
  call npm install
  popd
)

REM 3. 新窗口启动 Python 后端（监听 0.0.0.0:8888）
echo [启动] 正在独立窗口启动 CatCat 后端服务（端口 8888）...
start "CatCat Backend (8888)" /D "%~dp0" cmd /k python run_demo.py --host 0.0.0.0 --port 8888

REM 4. 校验 Expo 登录并启动二维码服务
cd /d "%~dp0ios-app"
if defined EXPO_TOKEN (
  echo [登录] 正在校验 EXPO_TOKEN 状态...
  call npx expo whoami
)

echo.
echo [就绪] 即将弹出二维码：请确保苹果手机与电脑在同一 Wi-Fi，且 Expo Go 已登录同一账号
echo ==================================================
call npx expo start
if errorlevel 1 pause
