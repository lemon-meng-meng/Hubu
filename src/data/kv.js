// 户部 - 本地 KV 存储
//
// 在 Electron 桌面端：通过 hubuNative.kvGet/kvSet（背后 safeStorage 加密）
// 在 Web/Android Capacitor：用 localStorage
//
// 这里把 API 密钥持久化为一个简单 dict，方便后续扩展。

const KEY = 'hubu-keys-v1';

export async function loadKeys() {
  try {
    if (window.hubuNative && typeof window.hubuNative.kvGet === 'function') {
      const v = await window.hubuNative.kvGet(KEY);
      if (v) return typeof v === 'string' ? JSON.parse(v) : v;
    }
    const s = localStorage.getItem(KEY);
    return s ? JSON.parse(s) : {};
  } catch (e) {
    console.warn('loadKeys fail', e);
    return {};
  }
}

export async function saveKeys(keys) {
  const str = JSON.stringify(keys);
  try {
    if (window.hubuNative && typeof window.hubuNative.kvSet === 'function') {
      await window.hubuNative.kvSet(KEY, str);
    } else {
      localStorage.setItem(KEY, str);
    }
    return true;
  } catch (e) {
    console.warn('saveKeys fail', e);
    return false;
  }
}

// 高分榜与回合记录（本地）
const SCORE_KEY = 'hubu-scores-v1';
export async function loadScores() {
  try {
    const s = localStorage.getItem(SCORE_KEY);
    return s ? JSON.parse(s) : [];
  } catch { return []; }
}
export function saveScores(arr) {
  localStorage.setItem(SCORE_KEY, JSON.stringify(arr));
}
