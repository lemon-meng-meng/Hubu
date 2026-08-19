#!/bin/bash
# 构建 Loongarch (loong64) 版 AppImage / Deb
# Electron 30+ 已内置 linux/loong64 构建支持；通过环境变量引导构建流程
set -e
TYPE="${1:-AppImage}"
echo "[hubu] 构建 Loongarch (loong64) 版本，目标格式: $TYPE"
# 先打包前端
npm run bundle
# 构建 linux 目标（electron-builder 会根据当前环境/配置选择合适的 electron 二进制）
# 对于 loong64，建议在 loong64 主机上直接运行本脚本
npx electron-builder --linux "$TYPE"
echo "[hubu] Loongarch 构建完成 (dist/)"
