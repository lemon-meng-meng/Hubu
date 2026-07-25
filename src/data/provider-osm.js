// OpenStreetMap 系街景数据源
//
// 中国国内可访问的 OSM 街景派生数据常用来源：
//   1. Mapilio (https://mapilio.com/) - 东南亚/欧洲覆盖较好
//   2. KartaView (https://kartaview.org) - 全球开源街景
//   3. OpenStreetCam 即 KartaView 旧名
//   4. OSM 自家无街景，但可使用 OpenStreetMap.org.cn 的瓦片作为地图底图（在 map-view.js）
//
// 由于 OSM 生态没有一个统一的"街景标准 API"，这里采用**通用 URL 模板**方案：
//   - 在【设置】中填入模板字符串：例如
//     https://your-endpoint/random-image?key={key}
//     该端点应返回 JSON: { lat, lng, url } 或 { data: { lat, lng, url } }
//   - 这样无论用户接 Mapilio 还是 KartaView 还是自建服务都能用
//
// 兼容回退：尝试 KartaView Open API 公开端点（如可用）。该端点国内访问可能不稳定，
// 用户可自行在【设置】中填入自定义 URL 模板以接入任意派生数据源。
//
// 是否就绪（isReady）的判断：
//   - 用户填了自定义模板 ⇒ ready
//   - 没填模板 ⇒ 默认开启 KartaView 公开端点尝试（isReady=true，
//     因为不需要 key；若最终失败则会在游戏内回退到其他源）
//   - 为了避免"开局即失败"的恶劣体验，当未填模板时给一个友好提示，
//     但仍然允许该源参与，让 fetchSceneWithFallback 的回退机制处理失败。

const KV_NEARBY = 'https://api.openstreetcam.org/api/1/photos/list-nearby';
// KartaView 公开端点（v1.0）：
const KARTAVIEW_NEARBY = 'https://kartaview.org/api/v1/photo/list/nearby';

export const OsmProvider = {
  id: 'osm',
  label: 'OpenStreetMap 系',
  needKey: false,
  keyName: 'osmTemplate',

  isReady(keys) {
    // 不需要 API key；只要用户启用此源（即便没有模板）都视为可用，
    // 但若未填模板会优先尝试 KartaView/OpenStreetCam 公开端点，失败则回退到其他源。
    // 此处返回 true 让该源可以参与到"多源随机+回退"的组合中。
    return true;
  },

  async randomScene(keys) {
    // 1) 优先使用用户自定义模板
    const tpl = keys && keys.osmTemplate && keys.osmTemplate.trim();
    if (tpl) {
      const url = tpl.replace(/\{key\}/g, encodeURIComponent(keys.osmKey || ''));
      const r = await fetch(url);
      if (!r.ok) throw new Error('OSM 自定义模板请求失败 ' + r.status);
      const data = await r.json();
      const d = data && (data.data || data);
      if (d && d.lat != null && d.lng != null && d.url) {
        return { lat: +d.lat, lng: +d.lng, meta: { imgUrl: d.url }, provider: 'osm' };
      }
      throw new Error('OSM 自定义模板返回数据格式无效（期望 {lat,lng,url}）');
    }

    // 2) 回退：尝试 KartaView / OpenStreetCam 公开端点
    const endpoints = [
      {
        url: (lat, lng) => `${KARTAVIEW_NEARBY}?lat=${lat}&lng=${lng}&radius=50&limit=20`,
        pickPath: (j) => (j && (j.data && j.data.items) || (j.data && j.data.currentPageItems) || j.data || []),
        pickPhoto: (it) => (it && (it.lth_name || it.file_url || it.thumb || it.photo)),
      },
      {
        // OpenStreetCam 兼容端点
        url: (lat, lng) => `${KV_NEARBY}?lat=${lat}&lng=${lng}&radius=50&page=1&limit=20`,
        pickPath: (j) => (j && (j.currentPageItems) || (j.data && j.data.currentPageItems) || []),
        pickPhoto: (it) => (it && (it.lth_name || it.file_url || it.thumb)),
      },
    ];

    for (let i = 0; i < 6; i++) {
      const lat = -55 + Math.random() * 110;
      const lng = -180 + Math.random() * 360;
      for (const ep of endpoints) {
        try {
          const res = await fetch(ep.url(lat, lng));
          if (!res.ok) continue;
          const j = await res.json();
          const items = ep.pickPath(j);
          if (!Array.isArray(items) || items.length === 0) continue;
          const item = items[Math.floor(Math.random() * items.length)];
          const photo = ep.pickPhoto(item);
          if (!photo) continue;
          const ilat = item.lat != null ? item.lat : (item.geometry && item.geometry.coordinates && item.geometry.coordinates[1]);
          const ilng = item.lng != null ? item.lng : (item.geometry && item.geometry.coordinates && item.geometry.coordinates[0]);
          if (ilat == null || ilng == null) continue;
          return {
            lat: +ilat,
            lng: +ilng,
            meta: { imgUrl: photo },
            provider: 'osm',
          };
        } catch (e) {
          console.warn('[osm] attempt', i, e.message);
        }
      }
    }
    throw new Error('OpenStreetMap 系街景获取失败：可在【设置】中填入自定义 URL 模板接入 Mapilio/KartaView');
  },

  render(ctx) {
    const { container, scene } = ctx;
    container.innerHTML = '';
    const img = document.createElement('img');
    img.src = scene.meta.imgUrl;
    img.alt = 'OSM 街景';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    container.appendChild(img);
    const tip = document.createElement('div');
    tip.style.cssText = 'position:absolute;bottom:8px;left:8px;background:#0009;color:#fff;padding:4px 8px;border-radius:4px;font-size:12px;';
    tip.textContent = '街景来源：OpenStreetMap 系派生数据';
    container.appendChild(tip);
  },
};
