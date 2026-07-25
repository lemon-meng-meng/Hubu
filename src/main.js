// 户部 - 应用主入口
//
// 职责：
//   1. 检查 Leaflet / mapillary-js 是否已加载
//   2. 读取本地 keys 与外观偏好（loadUI）
//   3. 应用外观偏好（applyUI），随后判断数据源是否充足
//   4. 数据源不足 -> 引导到设置；充足 -> 启动游戏

import { startGame } from './views/game.js';
import { openSettings } from './views/settings.js';
import { readyProviders } from './data/providers.js';
import { loadKeys as kvLoad } from './data/kv.js';
import { loadUI, applyUI } from './data/ui.js';

const rootEl = document.getElementById('app');
console.error('[hubu] main.js loaded, rootEl=', rootEl);

// 在渲染任何东西前先把外观偏好应用到 <html>，避免闪烁
loadUI().then((ui) => applyUI(ui)).catch((e) => {
  console.warn('[hubu] loadUI fail', e);
  applyUI({
    animOn: 1, glassOn: 1, glassColor: 'rgba(180, 140, 240, 0.45)', glassGradient: 1,
  });
});

async function tryStart(updatedKeys, updatedUI) {
  console.error('[hubu] tryStart begin');
  const keys = updatedKeys || await kvLoad();
  if (updatedUI) applyUI(updatedUI);
  console.error('[hubu] keys loaded:', Object.keys(keys));
  const ready = readyProviders(keys);
  const hasConcreteSource =
    !!keys.mapillaryToken ||
    !!keys.googleKey ||
    !!(keys.osmTemplate && keys.osmTemplate.trim());
  if (ready.length === 0 || !hasConcreteSource) {
    renderNeedConfig();
    return;
  }
  startGame(rootEl, keys, { tileset: keys.tileset || 'osm-china' });
}

function animButton(text, id) {
  const btn = document.createElement('button');
  btn.className = 'hubu-anim-btn';
  if (id) btn.id = id;
  btn.innerHTML = `
    <!-- From Uiverse.io by mishary_5473 -->
    <svg xmlns="http://www.w3.org/2000/svg" class="arr-2" viewBox="0 0 24 0">
      <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"></path>
    </svg>
    <span class="text">${text}</span>
    <span class="circle"></span>
    <svg xmlns="http://www.w3.org/2000/svg" class="arr-1" viewBox="0 0 24 24">
      <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"></path>
    </svg>
  `;
  // 修正 viewBox 笔误（避免 arr-2 因 viewBox 不当下不显示）
  btn.querySelector('.arr-2').setAttribute('viewBox', '0 0 24 24');
  return btn;
}

function renderNeedConfig() {
  rootEl.innerHTML = `
    <div class="hubu-intro">
      <div class="hubu-intro-inner hubu-glass is-glass">
        <h1>户部</h1>
        <p class="hubu-intro-sub">走遍天下，定位一方</p>
        <p>欢迎来到免费的图寻游戏【户部】。开始前，请先到【设置】中配置至少一个街景数据源的 API。
           推荐优先配置 <b>Mapillary</b>（注册并获取 access token 即可）；
           也可接入 OpenStreetMap 系派生街景（Mapilio / KartaView 等）；
           Google Street View 作为备用。</p>
        <div id="hubu-intro-actions" style="margin: 24px 0;"></div>
        <div class="hubu-intro-tip">
          <b>如何获取 Mapillary Token？</b><br>
          登陆 Mapillary -> 右上头像 -> Developers -> Register an application ->
          填写应用名，得到 client access token（格式 MLY|...），粘到设置页对应输入框即可。
        </div>
      </div>
    </div>
  `;
  const actHost = rootEl.querySelector('#hubu-intro-actions');
  const goBtn = animButton('前往设置');
  actHost.appendChild(goBtn);
  goBtn.onclick = () => openSettings(rootEl, tryStart);
}

// 顶部右侧"设置"按钮的事件代理
document.body.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'hubu-settings-btn') {
    openSettings(rootEl, tryStart);
  }
  // 兼容内嵌 svg/path 被点击：找最近的 .hubu-anim-btn#hubu-settings-btn
  const closest = e.target.closest && e.target.closest('#hubu-settings-btn');
  if (closest && !e.target.id) {
    openSettings(rootEl, tryStart);
  }
});

tryStart();
