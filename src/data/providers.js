// 户部 - 数据源注册与调度
//
// 设计目标：
//   1. 支持多个街景数据提供商（Mapillary / OpenStreetMap 系 / Google）
//   2. 用户在【设置】中分别填入各源的 API Key；至少配置 1 个即可开局
//   3. 仅 1 个源可用时只用它；2 个及以上时每回合随机选用其一
//   4. 一个源在请求阶段失败时自动回退到下一个可用源，避免单点故障
//
// 每个 provider 暴露统一接口：
//   id            : 唯一标识
//   label         : 显示名
//   needKey       : 是否需要 API Key
//   isReady(keys) : 根据当前 keys 判断此源是否可用
//   randomScene() : 返回 Promise<{lat,lng,meta?,render(ctx)}>
//   render(ctx)   : 将街景渲染到 ctx.container（HTMLElement）

import { MapillaryProvider } from './provider-mapillary.js';
import { OsmProvider }      from './provider-osm.js';
import { GoogleProvider }   from './provider-google.js';

export const PROVIDERS = [MapillaryProvider, OsmProvider, GoogleProvider];

export function readyProviders(keys) {
  return PROVIDERS.filter((p) => p.isReady(keys));
}

export function pickRandomProvider(keys) {
  const arr = readyProviders(keys);
  if (arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function fetchSceneWithFallback(keys) {
  // 返回 { provider, scene }
  // 任一源出错就回退到下一源；都失败抛错
  const arr = readyProviders(keys);
  if (arr.length === 0) throw new Error('尚未配置任何可用的街景数据源密钥，请到【设置】中填入');
  // 打乱顺序，让"随机 + 回退"同时满足
  const shuffled = arr.slice().sort(() => Math.random() - 0.5);
  let lastErr;
  for (const p of shuffled) {
    try {
      const scene = await p.randomScene(keys);
      if (!scene) throw new Error(p.id + ' 返回空街景');
      return { provider: p, scene };
    } catch (e) {
      console.warn('[hubu] 源', p.id, '失败，回退:', e.message);
      lastErr = e;
    }
  }
  throw lastErr || new Error('全部数据源均获取街景失败');
}
