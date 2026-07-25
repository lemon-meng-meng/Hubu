# 户部 (Hubu)

> 一款基于 OpenStreetMap / Mapillary / Google 的免费图寻（GeoGuessr-like）游戏。

## 命名由来

户部是中国古代政治制度三省六部制尚书省下的掌管户籍编纂的执行机构，中国古代"户部"为编制户籍经常需要走遍天下，与图寻"通过街景在线定位全球地点"的玩法高度相似，故名。

## 玩法

游戏随机分发一张街景图（由你配置的多个数据源中随机选取一个），玩家在世界地图上标注他认为的拍摄位置。提交后会显示正确坐标、连接两点并显示相差距离与得分。

## 数据源

默认支持以下三个数据源，可在【设置】中分别填入对应 API Key。

1. **Mapillary** — https://www.mapillary.com/ （注册开发者获取 access token）
2. **OpenStreetMap 系街景** — 使用 OSM 瓦片作为地图，并支持接入 Mapilio / KartaView 等街景派生数据（通过通用街景图 URL 模板配置）
3. **Google Street View** — 需要在国内能访问的 Google API（备用）

引擎规则：

- 至少配置 1 个 API 时即可开始游戏
- 仅配置 1 个时只调用该数据源
- 配置 2 个及以上时，每回合随机选用其中一个可用源（避免单点故障、增加多样性）

## 技术栈

- Electron（Linux DEB/AppImage、Windows EXE）
- Capacitor（Android APK）
- 原生 JS + Leaflet（OSM 地图）+ MapillaryJS（街景查看器）

## 开发与运行

```bash
# 安装依赖
npm install

# 仅打包前端（生成 public/bundle.js，必须先做，否则桌面/打包后是绿屏）
npm run bundle

# Web/Electron 开发（包含自动 bundle）
npm run dev:web

# 打包（每条命令都会先自动 bundle）
npm run dist:linux-deb
npm run dist:linux-appimage
npm run dist:win
npm run dist:android
```

> ⚠️ 关于"纯绿屏 无 UI"：历史上桌面前端通过 `<script type="module" src="./src/main.js">`
> 加载源码，在 Electron 的 `file://` 协议下，跨文件 ES module 静态 import 因 Origin 为
> "null" 被浏览器以 CORS 为由静默拒绝，导致 `main.js` 不执行，页面只剩浏览器窗口的
> 深绿色背景色，玩家看到的就是"纯绿屏 无操作界面"。现已用 esbuild 把 `src/` 打成
> 单文件 `public/bundle.js` 并以普通 `<script>` 引入，问题消除。修改 `src/**` 后，
> 务必先执行 `npm run bundle` 再运行/打包，否则会运行到旧的 bundle.js。

### Android 打包的环境要求

Gradle wrapper 默认从 services.gradle.org 下载，国内网络往往超时。本机已就绪的环境：

- **JDK 21**：使用 Android Studio 自带 JBR — `/opt/Android Studio/android-studio/jbr`
  （系统 `java` 为 JDK 8，AGP 8.2 要求 JDK ≥ 11）
- **Gradle 8.13**：已安装于 `~/.gradle/wrapper/dists/gradle-8.13-bin/.../gradle-8.13`
  （项目 wrapper 配置的是 8.2.1，直接用本地 8.13 即可，Capacitor 6 兼容）
- **Android SDK**：`~/Android/Sdk`（platforms: android-34/36）

一条命令完成 APK 构建（debug，无需签名）：

```bash
cd android
ANDROID_HOME="$HOME/Android/Sdk" \
ANDROID_SDK_ROOT="$HOME/Android/Sdk" \
JAVA_HOME="/opt/Android Studio/android-studio/jbr" \
/home/lemon/.gradle/wrapper/dists/gradle-8.13-bin/5xuhj0ry160q40clulazy9h7d/gradle-8.13/bin/gradle assembleDebug
```

产物位置：`android/app/build/outputs/apk/debug/app-debug.apk`

若要发布版（release）APK，需自备 keystore 并在 `android/app/build.gradle` 配置 signingConfig。

## 许可

本项目（户部 / Hubu）自身源代码采用 **Mozilla Public License 2.0 (MPL-2.0)** 开源，
完整文本见仓库根目录的 [LICENSE](./LICENSE) 文件。MPL-2.0 是"弱 copyleft"开源协议：

- 保留完全开源、可免费使用的特性；
- 允许商用、允许闭源作品与之链接；
- 仅要求：对项目自身的 MPL-2.0 源文件所做的修改，须以 MPL-2.0 继续开源（按文件粒度），
  其余部分（包含被链接的 MIT/BSD/Apache 等专有或自由代码）不受影响。

这意味着你既可保留商业化权利，也不会让整款游戏失去开源特性。

### 第三方组件与致谢

本游戏在开发过程中参考/使用了下列第三方项目与素材，其许可与本项目不冲突：

| 组件                                                                                                                              | 用途                                              | 许可              |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------- |
| [Leaflet](https://leafletjs.com/)                                                                                               | 地图引擎                                            | BSD-2-Clause    |
| [MapillaryJS](https://github.com/mapillary/mapillary-js)                                                                        | Mapillary 街景查看器                                 | MIT             |
| [Mapillary](https://www.mapillary.com/)                                                                                         | 街景数据源（API）                                      | 服务条款            |
| [OpenStreetMap / OSM China](https://www.openstreetmap.org.cn/)                                                                  | 地图底图与街景派生数据                                     | ODbL / CC-BY-SA |
| [Google Street View](https://developers.google.com/maps)                                                                        | 备用街景源                                           | Google API 服务条款 |
| [Electron](https://www.electronjs.org/)                                                                                         | 桌面打包（Linux DEB/AppImage、Windows EXE）            | MIT             |
| [Capacitor](https://capacitorjs.com/)                                                                                           | Android APK 打包                                  | MIT             |
| [esbuild](https://esbuild.github.io/)                                                                                           | 前端打包                                            | MIT             |
| [liquid-glass-react](https://github.com/rdev/liquid-glass-react)                                                                | 液态玻璃设计语言灵感来源（本项目以原生 JS 复刻该视觉效果，未直接引入其 React 组件） | MIT             |
| [WorldGuessr / worldguessr](https://github.com/WorldGuessr/worldguessr) / [guesswhereyouare.com](https://guesswhereyouare.com/) | 同类开源产品参考                                        | MIT             |
| [Uiverse.io — Button by mishary_5473](https://uiverse.io/mishary_5473/gentle-robin-87)                                          | 按钮动效样式（按 Uiverse 条款保留作者署名）                      | 见 Uiverse 使用条款  |

> 说明：Uiverse.io 要求使用其平台代码片段时保留作者署名；本项目已在 CSS 与对应 HTML 处保留
> `/* From Uiverse.io by mishary_5473 */` / `<!-- From Uiverse.io by mishary_5473 -->` 标注。
> liquid-glass-react 为 React 组件库，而本游戏前端为原生 JS（含 Electron/Capacitor 容器），
> 故本项目以原生 CSS/JS 复刻"液态玻璃"视觉效果，并未拷贝其源码，仅在 README 中致谢灵感来源；
> 即使后续正式接入其 npm 包，其 MIT 许可亦与 MPL-2.0 兼容。
