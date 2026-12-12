#!/bin/bash
# 万物原理馆 · Mac 启动脚本：双击这个文件就能运行。
cd "$(dirname "$0")/.." || exit 1

# 想换端口：去掉下一行开头的 #，把 8080 改成想要的数字
# export PORT=8080

# 双击打开的终端窗口不一定带着这些路径，Node.js 一般装在这里
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.volta/bin:$PATH"
# 离线包里自带的 Node.js 放在 runtime/node，有就优先用它，不用另外安装
if [ -x "$PWD/runtime/node/bin/node" ]; then
  export PATH="$PWD/runtime/node/bin:$PATH"
fi
if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
  . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
fi

pause() {
  echo
  read -r -n 1 -s -p "  按任意键关闭这个窗口……"
  echo
}

if ! command -v node >/dev/null 2>&1; then
  echo
  echo "  没有找到 Node.js，万物原理馆需要它才能运行。"
  echo "  请打开 https://nodejs.org 下载并安装 LTS（长期支持）版本，"
  echo "  装好以后，再双击这个文件。"
  pause
  exit 1
fi

if ! node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)'; then
  echo
  echo "  你电脑上的 Node.js 太旧了（现在是 $(node -v)，需要 18 或更新的版本）。"
  echo "  请打开 https://nodejs.org 重新下载并安装 LTS 版本。"
  pause
  exit 1
fi

# 只有 package.json 里写了依赖、又还没装过时，才需要安装（现在没有依赖，会直接跳过）
if node -e 'const p=require("./package.json");process.exit(Object.keys(p.dependencies||{}).length?0:1)' 2>/dev/null && [ ! -d node_modules ]; then
  echo "  第一次运行，正在安装需要的组件……"
  if ! npm install --omit=dev; then
    echo "  安装没有成功，请检查网络后再双击一次。"
    pause
    exit 1
  fi
fi

node server/index.js --open
code=$?
if [ $code -ne 0 ]; then pause; fi
exit $code
