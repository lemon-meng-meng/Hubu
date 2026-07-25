// 户部 - 前端打包脚本
//
// 为什么要打包：
//   public/index.html 在 Electron 桌面端是按 file:// 协议加载的。浏览器对
//   <script type="module"> 在 file:// 下（Origin 为 "null"）的静态 import
//   有严格的 CORS 限制——跨文件的模块加载会被静默拒绝，
//   结果就是 main.js 模块根本不会执行，UI 只停留在占位 div，
//   加上 BrowserWindow.backgroundColor 为深绿，玩家就会看到"纯绿屏、无 UI"。
//
//   把 src/main.js 及其依赖打成一个普通的 bundle.js（同源单文件，无 import）
//   即可在 file://（Electron 桌面）/ http(s)（Web）/ capacitor（Android）三种
//   环境下都稳定运行。
//
// 输出：public/bundle.js（运行时由 index.html 通过普通 <script> 引用）
//
// 运行：node build-scripts/bundle-web.js   或   npm run bundle

const fs = require('fs');
const path = require('path');
const { build } = require('esbuild');

const root = path.join(__dirname, '..');
const entry = path.join(root, 'src', 'main.js');
const outDir = path.join(root, 'public');
const outfile = path.join(outDir, 'bundle.js');

async function main() {
  if (!fs.existsSync(entry)) throw new Error('入口文件不存在: ' + entry);
  fs.mkdirSync(outDir, { recursive: true });

  const res = await build({
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    // 不做语法降级：Electron 桌面端 Chromium 124+ / 现代 WebView / 浏览器
    // 都原生支持 ES2024，避免 esbuild 在旧 target 下报"解构语法尚不支持"
    target: 'esnext',
    outfile,
    minify: !process.env.HUBU_NO_MINIFY,
    sourcemap: true,
    logLevel: 'info',
    legalComments: 'none',
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.HUBU_NO_MINIFY ? 'development' : 'production'),
    },
  });

  console.log('[hubu] bundle -> ' + path.relative(root, outfile));
  if (res && res.warnings && res.warnings.length) {
    console.warn('[hubu] build warnings:\n' + res.warnings.map((w) => w.text).join('\n'));
  }
}

main().catch((e) => {
  console.error('[hubu] bundle failed:', e);
  process.exit(1);
});
