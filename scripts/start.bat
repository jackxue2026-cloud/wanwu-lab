@echo off
chcp 65001 >nul
setlocal
title 万物原理馆
rem 万物原理馆 · Windows 启动脚本：双击这个文件就能运行。
cd /d "%~dp0.."

rem 想换端口：把下一行开头的 rem 去掉，把 8080 改成想要的数字
rem set PORT=8080

rem 离线包里自带的 Node.js 放在 runtime\node，有就优先用它，不用另外安装
set "NODE=node"
if exist "runtime\node\node.exe" (
  set "NODE=%CD%\runtime\node\node.exe"
  goto checkver
)
where node >nul 2>nul
if errorlevel 1 goto nonode
:checkver
"%NODE%" -e "process.exit(+process.versions.node.split('.')[0]>=18?0:1)"
if errorlevel 1 goto oldnode

rem 只有 package.json 里写了依赖、又还没装过时，才需要安装（现在没有依赖，会直接跳过）
"%NODE%" -e "const p=require('./package.json');process.exit(Object.keys(p.dependencies||{}).length?0:1)" >nul 2>nul
if errorlevel 1 goto run
if exist node_modules goto run
echo   第一次运行，正在安装需要的组件……
call npm install --omit=dev
if errorlevel 1 goto installfail

:run
"%NODE%" server\index.js --open
if errorlevel 1 pause
exit /b

:nonode
echo.
echo   没有找到 Node.js，万物原理馆需要它才能运行。
echo   请打开 https://nodejs.org 下载并安装 LTS（长期支持）版本，
echo   装好以后，再双击这个文件。
echo.
pause
exit /b 1

:oldnode
echo.
echo   你电脑上的 Node.js 太旧了，需要 18 或更新的版本。
echo   请打开 https://nodejs.org 重新下载并安装 LTS 版本。
echo.
pause
exit /b 1

:installfail
echo.
echo   安装没有成功，请检查网络后再双击一次。
echo.
pause
exit /b 1
