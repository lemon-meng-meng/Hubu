#!/usr/bin/env bash
# 户部 - Android APK 构建脚本
#
# 用法： bash build-scripts/build-android.sh
# 产物： android/app/build/outputs/apk/debug/app-debug.apk
#        并复制到 dist/户部-<version>-debug.apk
#
# 说明：本脚本绕过会卡在国内网络的 Gradle Wrapper（默认拉取 services.gradle.org），
# 直接使用本机已安装的 Gradle 8.13 + Android Studio 自带的 JBR (JDK 21)。
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# WebView 资源同步（public/ -> android/app/src/main/assets/public）
npx cap sync android

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
JAVA_HOME="${JAVA_HOME:-/opt/Android Studio/android-studio/jbr}"
export JAVA_HOME
GRADLE="${GRADLE:-/home/lemon/.gradle/wrapper/dists/gradle-8.13-bin/5xuhj0ry160q40clulazy9h7d/gradle-8.13/bin/gradle}"

echo "[hubu] JAVA_HOME=$JAVA_HOME"
echo "[hubu] GRADLE=$GRADLE"
echo "[hubu] ANDROID_HOME=$ANDROID_HOME"

cd android
"$GRADLE" assembleDebug

# 拷贝产物到 dist/
VERSION=$(node -p "require('$ROOT/package.json').version")
mkdir -p "$ROOT/dist"
cp app/build/outputs/apk/debug/app-debug.apk "$ROOT/dist/户部-${VERSION}-debug.apk"
echo "[hubu] APK -> $ROOT/dist/户部-${VERSION}-debug.apk"
