// 户部 - 设置视图（API Key 配置入口 + 外观设置）

import { loadKeys, saveKeys } from '../data/kv.js';
import { PROVIDERS, readyProviders } from '../data/providers.js';
import { loadUI, saveUI, defaultUI, applyUI, GLASS_COLORS } from '../data/ui.js';
import { t, setLang, getLang } from '../data/i18n.js';

export async function openSettings(rootEl, onDone) {
  const keys = await loadKeys();
  const ui = await loadUI();
  applyUI(ui);

  rootEl.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'hubu-settings';
  wrap.innerHTML = `
    <div class="hubu-settings-inner hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
      <h2>${t('settingsTitle')}</h2>
      <p class="hubu-tip">${t('settingsTip')}</p>

      <div class="hubu-form" id="hubu-api-form">
        <!-- 每个 API 一张独立的液态玻璃卡片，由左滑入并按顺序延时 -->
        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">${t('mapillaryToken')}</span>
          <input type="password" id="k-mapillaryToken" placeholder="MLY|..."/>
          <small class="hubu-api-hint">注册开发者获取：<a href="https://www.mapillary.com/dashboard/developers" target="_blank">mapillary.com/dashboard/developers</a></small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">${t('osmTemplate')}</span>
          <input type="text" id="k-osmTemplate" placeholder="${t('osmTemplatePlaceholder')}"/>
          <small class="hubu-api-hint">留空则尝试公开端点（国内可能不稳定，推荐自定义模板）</small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">OSM Key</span>
          <input type="password" id="k-osmKey" placeholder="${t('osmKeyPlaceholder')}"/>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">${t('googleKey')}</span>
          <input type="password" id="k-googleKey" placeholder="AIza..."/>
          <small class="hubu-api-hint">国内通常无法直接访问 Google API，备用</small>
        </label>

        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">${t('mapTileset')}</span>
          <select id="k-tileset">
            <option value="osm-china">OSM China (tile.openstreetmap.org.cn)</option>
            <option value="osm">OpenStreetMap Standard</option>
            <option value="osm-cyclreender">CyclOSM</option>
          </select>
          <small class="hubu-api-hint">${t('tilesetHint')}</small>
        </label>
      </div>

      <h3 style="color: var(--hubu-accent); margin-top: 28px;">外观</h3>
      <div class="hubu-form" id="hubu-ui-form">
        <label class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}">
          <span class="hubu-api-label">${t('glassEnable')}</span>
          <input type="checkbox" id="ui-glassOn" ${ui.glassOn ? 'checked' : ''}/>
          <small class="hubu-api-hint">${t('glassHint')}</small>
        </label>

        <div class="hubu-api-card hubu-glass ${ui.glassOn ? 'is-glass' : ''}" id="ui-glass-options">
          <span class="hubu-api-label">${t('glassColor')}</span>
          <select id="ui-glassColor">
            ${GLASS_COLORS.map(c => `<option value="${c.value}" ${c.value === ui.glassColor ? 'selected' : ''}>${c.label}</option>`).join('')}
          </select>
          <small class="hubu-api-hint">默认淡紫；由外往内渐变变淡</small>

          <span class="hubu-api-label" style="margin-top:8px;">${t('glassGradient')}</span>
          <input type="checkbox" id="ui-glassGradient" ${ui.glassGradient ? 'checked' : ''}/>
          <small class="hubu-api-hint">${t('glassGradientHint')}</small>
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
  const saveBtn = setAButton(wrap.querySelector('#hubu-save'), t('saveAndBack'));
  const backBtn = setAButton(wrap.querySelector('#hubu-back'), t('backWithoutSave'));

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
      animOn: 0,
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
  ['ui-glassOn', 'ui-glassColor', 'ui-glassGradient'].forEach(id => {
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
