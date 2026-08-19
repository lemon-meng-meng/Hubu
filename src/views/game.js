// 户部 - 游戏主视图
//
// 流程：
//   start -> 抽取街景 -> 调用 provider.render 渲染到 #hubu-street
//           -> 用户点击地图标注 -> [提交] -> revealResult 显示结果 + 距离 + 得分
//           -> [下一回合]
//
// 默认每局 5 回合，累计得分。
//
// 本视图同时负责：
//   - 启动动画：两小球从右下与左上浮入 → 扩散成主界面（街景全屏 + 右下角液态玻璃地图）
//   - 指南针：街景区左上角，监听数据源姿态更新（mapillary-js 的 bearing 事件等）
//   - 地图缩放：地图默认右下角小长方形，鼠标 hover 后放大到 3/5 × 3/5 屏大小
//   - 按钮：全部采用 .hubu-anim-btn（From Uiverse.io by mishary_5473）

import { fetchSceneWithFallback, PROVIDERS } from '../data/providers.js';
import { createMap, bindGuessClick, revealResult, resetMap, getGuess, refreshMapSize } from '../components/map-view.js';
import { createCompass } from '../components/compass.js';
import { scoreFor, haversineKm, formatDistance } from '../data/scoring.js';
import { loadScores, saveScores } from '../data/kv.js';
import { loadUI, applyUI } from '../data/ui.js';

const ROUNDS = 5;

export async function startGame(rootEl, keys, opts = {}) {
  const ui = await loadUI();
  applyUI(ui);

  rootEl.innerHTML = '';
  const stage = tpl();
  rootEl.appendChild(stage);
  addBottomToolbar(rootEl);
  bootGame(stage, rootEl, keys, opts, ui);
}

async function bootGame(stageWrap, rootEl, keys, opts, ui) {
  const streetEl = stageWrap.querySelector('#hubu-street');
  const mapWrapperEl = stageWrap.querySelector('#hubu-map-wrap');
  const mapEl = stageWrap.querySelector('#hubu-map');
  const compassHost = stageWrap.querySelector('#hubu-compass-host');
  const guessBtn = stageWrap.querySelector('#hubu-guess');
  const nextBtn  = stageWrap.querySelector('#hubu-next');
  const hud      = stageWrap.querySelector('#hubu-hud');
  const result   = stageWrap.querySelector('#hubu-result');
  const provBox  = stageWrap.querySelector('#hubu-provider');

  let round = 0;
  let total = 0;
  let current = null; // { provider, scene }
  let currentCleanup = null;
  let compass = null;

  const map = createMap(mapEl, { tileset: opts.tileset || 'osm-china' });
  if (!map) { alert('地图库加载失败'); return; }
  // 简化：只刷新一次，避免重复刷新导致卡顿
  refreshMapSize(map);
  bindGuessClick(map, () => { updateHud(); refreshMapSize(map); });

  // 指南针
  if (compassHost) compass = createCompass(compassHost);

  function updateHud() {
    const displayRound = Math.min(round, ROUNDS);
    hud.textContent = `第 ${displayRound}/${ROUNDS} 回合  ·  累计 ${total} 分`;
    provBox.textContent = current ? `本回街景源：${current.provider.label}` : '';
  }

  async function newRound() {
    round++;
    if (round > ROUNDS) { finishGame(); return; }
    if (currentCleanup) { try { currentCleanup(); } catch (_) {} currentCleanup = null; }
    result.style.display = 'none';
    result.textContent = '';
    nextBtn.style.display = 'none';
    guessBtn.style.display = '';
    guessBtn.disabled = true;
    resetMap(map);
    streetEl.innerHTML = '<div class="hubu-loading">正在抽取街景…</div>';
    if (compass) compass.setBearing(0);

    try {
      current = await fetchSceneWithFallback(keys);
    } catch (e) {
      streetEl.innerHTML = `<div class="hubu-error">${e.message}<br>请到【设置】填入 API Key</div>`;
      return;
    }

    streetEl.innerHTML = '';
    const ctx = { container: streetEl, scene: current.scene, keys, _cleanup: null, ui };
    try {
      current.provider.render(ctx);
      currentCleanup = ctx._cleanup || null;
      // 若数据源在 ctx 上挂了 onBearing 更新回调，绑定到指南针
      if (ctx.onBearing && compass) ctx.onBearing((deg) => compass.setBearing(deg));
    } catch (e) {
      streetEl.innerHTML = `<div class="hubu-error">渲染失败：${e.message}</div>`;
    }

    updateHud();
  }

  guessBtn.addEventListener('click', () => {
    const g = getGuess(map);
    if (!g) { alert('请先在地图上点击标注你的猜测'); return; }
    const guess = { lat: g.lat, lng: g.lng };
    const truth = { lat: current.scene.lat, lng: current.scene.lng };
    const dist = revealResult(map, guess, truth);
    const sc = scoreFor(dist);
    total += sc;
    result.style.display = 'block';
    result.innerHTML = `距离正确位置 <b>${formatDistance(dist)}</b><br>本回合得分 <b>${sc}</b> · 累计 <b>${total}</b>`;
    guessBtn.style.display = 'none';
    nextBtn.style.display = '';
    refreshMapSize(map);
    updateHud();
  });

  nextBtn.addEventListener('click', () => newRound());

  async function finishGame() {
    if (currentCleanup) { try { currentCleanup(); } catch (_) {} currentCleanup = null; }
    if (compass) compass.destroy();
    streetEl.innerHTML = `
      <div class="hubu-final">
        <div class="hubu-final-inner hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <h2>本局结束</h2>
          <p>累计总分：<b>${total}</b> / ${5000 * ROUNDS}</p>
          <p>${verdict(total)}</p>
        </div>
      </div>
    `;
    guessBtn.style.display = 'none';
    nextBtn.style.display = '';
    nextBtn.textContent = '再来一局';
    nextBtn.onclick = () => { total = 0; round = 0; nextBtn.textContent = '下一回合'; nextBtn.onclick = null; newRound(); };
    const scores = await loadScores();
    scores.push({ total, date: new Date().toISOString() });
    saveScores(scores);
  }

  await newRound();
}

function verdict(t) {
  const max = 5000 * ROUNDS;
  const r = t / max;
  if (r >= 0.95) return '神乎其技，似乎走过天下！';
  if (r >= 0.80) return '老成持重，颇有户部之风。';
  if (r >= 0.60) return '见多识广，可派往江南。';
  if (r >= 0.40) return '尚需历练，先去几趟州县吧。';
  if (r >= 0.20) return '还需勤勉，户部录用再议。';
  return '此番差矣，且回家温习地图。';
}

// 把"按钮"渲染为 .hubu-anim-btn（含 Uiverse 两个箭头与扩散圆）
function animButton(text, extraClass = '') {
  const btn = document.createElement('button');
  btn.className = 'hubu-anim-btn ' + extraClass;
  btn.innerHTML = `
    <!-- From Uiverse.io by mishary_5473 -->
    <svg xmlns="http://www.w3.org/2000/svg" class="arr-2" viewBox="0 0 24 24">
      <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"></path>
    </svg>
    <span class="text">${text}</span>
    <span class="circle"></span>
    <svg xmlns="http://www.w3.org/2000/svg" class="arr-1" viewBox="0 0 24 24">
      <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"></path>
    </svg>
  `;
  return btn;
}

function tpl() {
  const wrap = document.createElement('div');
  wrap.className = 'hubu-game';
  wrap.innerHTML = `
    <div class="hubu-toolbar hubu-glass is-glass">
      <div id="hubu-hud">准备中…</div>
      <div id="hubu-provider"></div>
    </div>
    <div class="hubu-stage">
      <div id="hubu-street" class="hubu-street"></div>
      <div id="hubu-compass-host"></div>
      <div class="hubu-map-wrap hubu-glass is-glass">
        <div id="hubu-map" class="hubu-map"></div>
        <div class="hubu-map-actions" id="hubu-map-actions"></div>
      </div>
      <div id="hubu-result" class="hubu-result hubu-glass is-glass"></div>
      <div class="hubu-actions"></div>
    </div>
  `;
  // 按钮采用动效按钮（Uiverse by mishary_5473）
  const actions = wrap.querySelector('#hubu-map-actions');
  const guess = animButton('提交猜测');
  guess.id = 'hubu-guess';
  guess.disabled = true;
  const next = animButton('下一回合');
  next.id = 'hubu-next';
  next.style.display = 'none';
  actions.appendChild(guess);
  actions.appendChild(next);

  // 工具栏右侧"设置"按钮也用动效按钮
  const toolbar = wrap.querySelector('.hubu-toolbar');
  const settings = animButton('设置');
  settings.id = 'hubu-settings-btn';
  toolbar.appendChild(settings);

  return wrap;
}

function addBottomToolbar(rootEl) {
  // 在应用底部添加语言切换和字体切换按钮（非游戏画布内）
  if (document.getElementById('hubu-bottom-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'hubu-bottom-bar';
  bar.style.cssText = 'position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:100;display:flex;gap:12px;padding:6px 14px;background:rgba(15,30,25,0.75);backdrop-filter:blur(8px);border-radius:999px;border:1px solid rgba(255,255,255,0.15);font-size:13px;color:#f5efe0;font-family:inherit;user-select:none;';
  bar.innerHTML = `
    <button id="hubu-lang-btn" style="background:transparent;border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:4px 12px;color:#f5efe0;cursor:pointer;font-family:inherit;font-size:12px;">语言 / Language</button>
    <button id="hubu-font-btn" style="background:transparent;border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:4px 12px;color:#f5efe0;cursor:pointer;font-family:inherit;font-size:12px;">字体 / Font</button>
  `;
  document.body.appendChild(bar);
  document.getElementById('hubu-lang-btn').onclick = () => {
    const current = window.__hubuLang || 'zh';
    const next = current === 'zh' ? 'en' : 'zh';
    window.__hubuLang = next;
    import('../data/i18n.js').then(({ setLang }) => { setLang(next); window.location.reload(); });
  };
  document.getElementById('hubu-font-btn').onclick = () => {
    const fonts = ['HarmonyOS_Sans_Regular', 'HarmonyOS_Sans_Medium', 'HarmonyOS_Sans_Bold', 'HarmonyOS_Sans_Light', 'HarmonyOS_Sans_Thin', 'HarmonyOS_Sans_Black'];
    const current = window.__hubuFont || fonts[0];
    const idx = (fonts.indexOf(current) + 1) % fonts.length;
    window.__hubuFont = fonts[idx];
    document.documentElement.style.fontFamily = `"${fonts[idx]}", "HarmonyOS Sans SC", "PingFang SC", sans-serif`;
  };
}
