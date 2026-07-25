// 户部 - 视觉外观设置（液态玻璃 / 动画 / 颜色 / 渐变）
//
// 设计目标：
//   1. 用户可在【设置】中开关"液态玻璃"与"动画"
//   2. 在开启液态玻璃时，可选择玻璃颜色（含"无颜色"），以及是否渐变
//   3. 这些外观偏好与 API keys 分开存储（kv 里的 hubu-ui-v1），但为简化，
//      我们直接复用同一桶 keys，仅做命名空间隔离（前缀 ui.*），用户用不到。
//
// 暴露接口：
//   defaultUI()
//   applyUI(ui, rootEl)            应用到 DOM（在 documentElement 上挂 class 与 css var）
//   loadUI()                        读取本地（kv）UI 偏好
//   saveUI(ui)                      保存
//   mergeUI(stored)                 兜底合并默认

import { loadKeys, saveKeys } from './kv.js';

const UI_KEY = 'hubu-ui-v1';

export function defaultUI() {
  return {
    animOn: 1,            // 是否开启动画
    glassOn: 1,           // 是否启用液态玻璃
    glassColor: 'rgba(180, 140, 240, 0.45)', // 玻璃颜色（或 "transparent" 表示无颜色）
    glassGradient: 1,     // 是否渐变（外深内淡）
  };
}

export async function loadUI() {
  const keys = await loadKeys();
  const raw = keys && keys[UI_KEY];
  if (!raw || typeof raw !== 'object') return defaultUI();
  return mergeUI(raw);
}

export async function saveUI(ui) {
  const keys = await loadKeys();
  keys[UI_KEY] = ui;
  await saveKeys(keys);
}

export function mergeUI(stored) {
  const d = defaultUI();
  return {
    animOn: stored.animOn != null ? !!stored.animOn : d.animOn,
    glassOn: stored.glassOn != null ? !!stored.glassOn : d.glassOn,
    glassColor: stored.glassColor != null ? stored.glassColor : d.glassColor,
    glassGradient: stored.glassGradient != null ? !!stored.glassGradient : d.glassGradient,
  };
}

// 应用到 DOM；rootEl 默认 document.documentElement（<html>）
export function applyUI(ui, rootEl) {
  const el = rootEl || document.documentElement;
  if (ui.glassOn) {
    el.classList.add('glass-enabled');
    el.classList.remove('glass-off');
  } else {
    el.classList.remove('glass-enabled');
    el.classList.add('glass-off');
  }
  if (ui.glassGradient) el.classList.remove('no-gradient');
  else el.classList.add('no-gradient');
  if (ui.animOn) el.classList.remove('no-anim');
  else el.classList.add('no-anim');
  el.style.setProperty('--hubu-glass-color', ui.glassColor || 'transparent');
  el.style.setProperty('--hubu-glass-on', ui.glassOn ? '1' : '0');
  el.style.setProperty('--hubu-glass-gradient', ui.glassGradient ? '1' : '0');
  el.style.setProperty('--hubu-anim-on', ui.animOn ? '1' : '0');
}

// 玻璃颜色候选（默认 + 调色板；"无颜色"用 transparent）
export const GLASS_COLORS = [
  { label: '淡紫（默认）', value: 'rgba(180, 140, 240, 0.45)' },
  { label: '深紫', value: 'rgba(120, 90, 200, 0.55)' },
  { label: '浅紫蓝', value: 'rgba(150, 160, 255, 0.4)' },
  { label: '翠绿', value: 'rgba(120, 200, 160, 0.4)' },
  { label: '暖琥珀', value: 'rgba(220, 180, 110, 0.4)' },
  { label: '冷蓝灰', value: 'rgba(130, 160, 200, 0.4)' },
  { label: '无颜色（透明）', value: 'transparent' },
];
