@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

cd /d "%~dp0"

echo ==================================================
echo   CatCat 养猫管家 · 一键启动（Windows 测试版）
echo ==================================================

REM 1. 自动读取同目录 .env（容错去空格与引号）
if exist ".env" (
  echo [OK] 已加载本地 .env 配置
  for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
    set "K=%%A"
    set "V=%%B"
    for /f "tokens=* delims= " %%K in ("!K!") do set "K=%%K"
    for /f "tokens=* delims= " %%V in ("!V!") do set "V=%%V"
    set "K=!K: =!"
    if not "!K!"=="" (
      set "V=!V:"=!"
      set "V=!V:'=!"
      set "!K!=!V!"
    )
  )
)

REM 2. 若 .env 未手动指定代理，自动探测 Windows 系统代理
if not defined HTTPS_PROXY if not defined HTTP_PROXY (
  for /f "tokens=3" %%E in ('reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings" /v ProxyEnable 2^>nul ^| findstr /i ProxyEnable') do (
    if "%%E"=="0x1" (
      for /f "tokens=3" %%P in ('reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings" /v ProxyServer 2^>nul ^| findstr /i ProxyServer') do (
        set "SYS_PROXY=%%P"
        echo !SYS_PROXY! | findstr /i "http://" >nul
        if errorlevel 1 set "SYS_PROXY=http://!SYS_PROXY!"
        set "HTTP_PROXY=!SYS_PROXY!"
        set "HTTPS_PROXY=!SYS_PROXY!"
        echo [OK] 自动检测到 Windows 系统代理：!HTTPS_PROXY!
      )
    )
  )
)

if defined HTTPS_PROXY set "PROXY_URL=%HTTPS_PROXY%"
if not defined PROXY_URL if defined HTTP_PROXY set "PROXY_URL=%HTTP_PROXY%"
if defined PROXY_URL (
  set "HTTP_PROXY=%PROXY_URL%"
  set "HTTPS_PROXY=%PROXY_URL%"
  set "http_proxy=%PROXY_URL%"
  set "https_proxy=%PROXY_URL%"
  set "NODE_USE_ENV_PROXY=1"
  set "NO_PROXY=localhost,127.0.0.1,::1,192.168.0.0/16,10.0.0.0/8,172.16.0.0/12"
  echo [OK] 已为终端启用代理：%PROXY_URL%
)

REM 3. 首次自动安装缺失依赖
python -c "import httpx, jsonschema" >nul 2>&1
if errorlevel 1 (
  echo [安装] 首次运行：正在安装 Python 后端依赖...
  pip install -r backend\requirements.txt
  if errorlevel 1 goto :fail
)

if not exist "ios-app\node_modules" (
  echo [安装] 首次运行：正在安装 Expo iOS 依赖...
  pushd ios-app
  call npm install
  if errorlevel 1 (
    popd
    goto :fail
  )
  popd
)

REM 4. 新窗口启动 Python 后端（监听 0.0.0.0:18888 并做健康检查）
set "CATCAT_PORT=18888"
curl -fsS --noproxy "*" "http://127.0.0.1:%CATCAT_PORT%/api/v1/health" 2>nul | findstr /c:"CatCat API" >nul
if not errorlevel 1 (
  echo [OK] %CATCAT_PORT% 端口已有 CatCat 后端在运行，直接复用
) else (
  echo [启动] 正在独立窗口启动 CatCat 后端服务（端口 %CATCAT_PORT%）...
  start "CatCat Backend (%CATCAT_PORT%)" /D "%~dp0" cmd /k python run_demo.py --host 0.0.0.0 --port %CATCAT_PORT%
  timeout /t 2 /nobreak >nul
  curl -fsS --noproxy "*" "http://127.0.0.1:%CATCAT_PORT%/api/v1/health" 2>nul | findstr /c:"CatCat API" >nul
  if errorlevel 1 (
    echo [警告] 暂未检测到 %CATCAT_PORT% 健康响应，请留意新弹出的 CatCat Backend 窗口是否有报错。
  ) else (
    echo [OK] CatCat 后端健康检查通过（http://127.0.0.1:%CATCAT_PORT%/api/v1/health）！
  )
)

REM 5. 强制确认 Expo CLI 已登录（未登录则自动引导登录一次并记住）
cd /d "%~dp0ios-app"
echo [登录] 正在检查 Expo CLI 登录状态...
set "EXPO_USER="
for /f "delims=" %%U in ('call npx expo whoami 2^>nul') do set "EXPO_USER=%%U"

if not defined EXPO_USER goto :need_login
echo !EXPO_USER! | findstr /i "Not logged in" >nul
if not errorlevel 1 goto :need_login
goto :logged_in

:need_login
echo [提示] 当前电脑端 Expo CLI 尚未登录，马上引导你登录一次（以后会自动记住）...
if defined EXPO_TOKEN (
  echo [提示] .env 中的 EXPO_TOKEN 校验未通过，改用账号密码登录...
  set "EXPO_TOKEN="
)
echo [提示] 请在下方输入你的 Expo 用户名（如 catherine08）和你在 expo.dev 设置的密码：
call npx expo login
if errorlevel 1 goto :fail
set "EXPO_USER="
for /f "delims=" %%U in ('call npx expo whoami 2^>nul') do set "EXPO_USER=%%U"
if not defined EXPO_USER goto :fail

:logged_in
echo [OK] Expo CLI 已登录账号：%EXPO_USER%
echo.
echo [就绪] 即将弹出二维码：请确保苹果手机与电脑在同一 Wi-Fi，且 Expo Go 已登录 "%EXPO_USER%"
echo ==================================================
call npx expo start
if errorlevel 1 goto :fail
exit /b 0

:fail
echo.
echo [错误] 启动未完成，请查看上方报错信息（常见原因：代理未开或账号密码有误）。
pause
exit /b 1
