// 户部 - Web 静态构建脚本
//
// 此脚本把 src/main.js 通过 esbuild 打包为 public/bundle.js（同源单文件，
// 避免 file:// 跨文件 ES module 被拦截的问题），然后把 public/ 整合为
// 可部署到 Web / 部署到 Capacitor(webDir=public) / Electron 资源目录的
// 静态资源。打包后的 bundle.js 是普通 script，无需 module 支持。
//
// 运行方式：node build-scripts/build-web.js   或   npm run build:web
// 输出目录：dist-web/

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist-web');

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function main() {
  // 1) 先打包前端
  execSync('node "' + path.join(__dirname, 'bundle-web.js') + '"', { stdio: 'inherit', cwd: root });

  if (fs.existsSync(out)) {
    fs.rmSync(out, { recursive: true, force: true });
  }
  fs.mkdirSync(out, { recursive: true });
  // 2) 拷贝 public/（含刚生成的 bundle.js、css、assets、index.html）
  const publicDir = path.join(root, 'public');
  copyDirRecursive(publicDir, out);
  // 3) 不再单独拷贝 src/ —— 入口已 bundle 进 bundle.js；保留 src/ 为源码用途
  // 但为了方便后续源码可读，仍把 src/ 同步进 dist-web/src（不影响运行）
  copyDirRecursive(path.join(root, 'src'), path.join(out, 'src'));
  // package.json 便于部署端可识别
  fs.copyFileSync(path.join(root, 'package.json'), path.join(out, 'package.json'));
  console.log('[hubu] web build -> ' + out);
}

main();
