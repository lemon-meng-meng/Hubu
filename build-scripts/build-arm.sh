#!/bin/bash
# 构建 ARM 版（arm64 / armv7l）AppImage / Deb
# Electron 依赖原生指令集（Chromium、Node、V8），因此必须构建与目标 CPU 匹配的二进制版本
set -e
TYPE="${1:-AppImage}"
echo "[hubu] 构建 ARM 版本（依赖原生 x86/ARM 指令集，必须为目标 CPU 构建匹配二进制），目标格式: $TYPE"
# Electron 30 提供 armv7l 和 arm64 的 linux 二进制
npm run bundle
# 使用电子构建器构建 ARM 目标（在 ARM 主机上直接运行即可生成正确架构产物）
# 在 x86_64 主机上交叉构建需要额外的 electron 交叉编译工具链，这里提供脚本供 ARM 主机直接使用
npx electron-builder --linux "$TYPE"
echo "[hubu] ARM 构建完成 (dist/)"
