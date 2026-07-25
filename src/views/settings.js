// 户部 - 设置视图（API Key 配置入口 + 外观设置）

import { loadKeys, saveKeys } from '../data/kv.js';
import { PROVIDERS, readyProviders } from '../data/providers.js';
import { loadUI, saveUI, defaultUI, applyUI, GLASS_COLORS } from '../data/ui.js';

export async function openSettings(rootEl, onDone) {
  const keys = await loadKeys();
  const ui = await loadUI();
  applyUI(ui);

  rootEl.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'hubu-settings';
  wrap.innerHTML = `
    <div class="hubu-settings-inner hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
      <h2>设置 · 数据源 API Key</h2>
      <p class="hubu-tip">至少配置 1 个即可开局；配置 2 个或更多，引擎会每回合随机选用其一，并在某个源失败时自动回退。</p>

      <div class="hubu-form" id="hubu-api-form">
        <!-- 每个 API 一张独立的液态玻璃卡片，由左滑入并按顺序延时 -->
        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">Mapillary Access Token</span>
          <input type="password" id="k-mapillaryToken" placeholder="MLY|..."/>
          <small class="hubu-api-hint">注册开发者获取：<a href="https://www.mapillary.com/dashboard/developers" target="_blank">mapillary.com/dashboard/developers</a></small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">OpenStreetMap 系（可选自定义模板）</span>
          <input type="text" id="k-osmTemplate" placeholder="https://your-endpoint/random?key={key}  返回 {lat,lng,url}"/>
          <small class="hubu-api-hint">留空则尝试 KartaView/OpenStreetCam 公开端点（国内可能不稳定，推荐自定义模板）</small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">OSM 模板占位 Key</span>
          <input type="password" id="k-osmKey" placeholder="（若模板使用 {key} 才需要）"/>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">Google Street View API Key</span>
          <input type="password" id="k-googleKey" placeholder="AIza..."/>
          <small class="hubu-api-hint">国内通常无法直接访问 Google API，备用</small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">地图底图</span>
          <select id="k-tileset">
            <option value="osm-china">OSM China (tile.openstreetmap.org.cn)</option>
            <option value="osm">OpenStreetMap 标准</option>
            <option value="osm-cyclreender">CyclOSM</option>
          </select>
          <small class="hubu-api-hint">国内访问首选 OSM China</small>
        </label>
      </div>

      <h3 style="color: var(--hubu-accent); margin-top: 28px;">外观</h3>
      <div class="hubu-form" id="hubu-ui-form">
        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">开启动画</span>
          <input type="checkbox" id="ui-animOn" ${ui.animOn ? 'checked' : ''}/>
          <small class="hubu-api-hint">包含启动双球进场、设置卡片左滑入与按钮悬停态</small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">启用液态玻璃</span>
          <input type="checkbox" id="ui-glassOn" ${ui.glassOn ? 'checked' : ''}/>
          <small class="hubu-api-hint">关闭后界面退化为半透明暗板</small>
        </label>

        <div class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}" id="ui-glass-options">
          <span class="hubu-api-label">玻璃颜色</span>
          <select id="ui-glassColor">
            ${GLASS_COLORS.map(c => `<option value="${c.value}" ${c.value === ui.glassColor ? 'selected' : ''}>${c.label}</option>`).join('')}
          </select>
          <small class="hubu-api-hint">默认淡紫；由外往内渐变变淡</small>

          <span class="hubu-api-label" style="margin-top:8px;">是否渐变（外深内淡）</span>
          <input type="checkbox" id="ui-glassGradient" ${ui.glassGradient ? 'checked' : ''}/>
          <small class="hubu-api-hint">关闭后整面玻璃只用纯色，无径向渐变</small>
        </div>
      </div>

      <div class="hubu-settings-actions">
        <button id="hubu-save"></button>
        <button id="hubu-back"></button>
      </div>
      <div id="hubu-status" class="hubu-status"></div>
    </div>
  `;
  rootEl.appendChild(wrap);

  // 动效按钮（Uiverse by mishary_5473）
  function setAButton(host, text) {
    const b = document.createElement('button');
    b.className = 'hubu-anim-btn';
    b.innerHTML = `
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
    host.appendChild(b);
    return b;
  }
  const saveBtn = setAButton(wrap.querySelector('#hubu-save'), '保存并返回');
  const backBtn = setAButton(wrap.querySelector('#hubu-back'), '不保存返回');

  // 填充已有 Key
  ['mapillaryToken', 'osmTemplate', 'osmKey', 'googleKey', 'tileset'].forEach(id => {
    const el = wrap.querySelector('#k-' + id);
    if (el) el.value = keys[id] || (id === 'tileset' ? 'osm-china' : '');
  });

  function status(msg, ok = true) {
    const s = wrap.querySelector('#hubu-status');
    s.textContent = msg;
    s.style.color = ok ? '#0a3' : '#c12';
  }

  // 实时预览外观
  function currentUIFromForm() {
    return {
      animOn: !!wrap.querySelector('#ui-animOn').checked,
      glassOn: !!wrap.querySelector('#ui-glassOn').checked,
      glassColor: wrap.querySelector('#ui-glassColor').value,
      glassGradient: !!wrap.querySelector('#ui-glassGradient').checked,
    };
  }
  function applyPreview() {
    const newUI = currentUIFromForm();
    applyUI(newUI);
    // 关闭玻璃时同时给当前卡片去掉玻璃外壳，实时反映
    wrap.querySelectorAll('.hubu-glass').forEach((el) => {
      if (newUI.glassOn) { el.classList.add('is-glass'); el.classList.remove('glass-off'); }
      else { el.classList.remove('is-glass'); el.classList.add('glass-off'); }
    });
    const opts = wrap.querySelector('#ui-glass-options');
    if (opts) {
      opts.style.opacity = newUI.glassOn ? '1' : '0.45';
      opts.style.pointerEvents = newUI.glassOn ? 'auto' : 'none';
    }
  }
  ['ui-animOn', 'ui-glassOn', 'ui-glassColor', 'ui-glassGradient'].forEach(id => {
    const el = wrap.querySelector('#' + id);
    if (el) el.addEventListener('change', applyPreview);
  });
  applyPreview();

  saveBtn.addEventListener('click', async () => {
    const newKeys = {};
    ['mapillaryToken', 'osmTemplate', 'osmKey', 'googleKey', 'tileset'].forEach(id => {
      const el = wrap.querySelector('#k-' + id);
      const v = el.value.trim();
      if (v) newKeys[id] = v;
    });
    const ready = readyProviders(newKeys);
    if (ready.length === 0) {
      if (!confirm('当前没有任何可用数据源密钥，将无法开始游戏。仍要保存吗？')) return;
    }
    await saveKeys(newKeys);

    // 保存外观偏好
    const newUI = currentUIFromForm();
    await saveUI(newUI);
    applyUI(newUI);

    status(`已保存。可用数据源 ${ready.length} 个：${ready.map(p => p.label).join(' / ') || '（无）'}`, ready.length > 0);
    setTimeout(() => onDone({ ...newKeys }, newUI), 600);
  });

  backBtn.addEventListener('click', () => onDone(keys, ui));
}
