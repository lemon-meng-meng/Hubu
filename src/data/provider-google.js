// Google Street View 数据源（备用，国内通常无法直接访问）
//
// Google 提供两种接入方式：
//   A. Street View Static API：直接生成图片，需要 API Key
//      GET https://maps.googleapis.com/maps/api/streetview?size=640x640&location=LAT,LNG&key=KEY
//      返回固定经纬度的街景图（无元信息）
//   B. Embed API：iframe 嵌入，让玩家看全景
//      https://developers.google.com/maps/documentation/embed/street-view
//      需要 Key
//
// 但 Google 不会"列出全球所有街景位置"，所以随机分发必须借助
// Google Roads/Geocode API 或先从 OSM/城市列表随机一个坐标，再请求 Street View Static。
// 这里采用方案：
//   1. 从内置【全球城市/道路坐标列表】随机一个点
//   2. 用 Street View Static API 出图
//   3. metadata 端点校验此点附近确实有街景；没有就重抽

const GOOGLE_META = 'https://maps.googleapis.com/maps/api/streetview/metadata';
const GOOGLE_IMG = 'https://maps.googleapis.com/maps/api/streetview';

// 简化的全球城市/标志性道路坐标池（可扩展）
const POINTS = [
  { lat: 40.7580, lng: -73.9855, name: 'New York' },
  { lat: 51.5007, lng: -0.1246, name: 'London' },
  { lat: 35.6586, lng: 139.7454, name: 'Tokyo' },
  { lat: 48.8566, lng: 2.3522, name: 'Paris' },
  { lat: -33.8688, lng: 151.2093, name: 'Sydney' },
  { lat: 37.7749, lng: -122.4194, name: 'San Francisco' },
  { lat: 52.5200, lng: 13.4050, name: 'Berlin' },
  { lat: 41.9028, lng: 12.4964, name: 'Rome' },
  { lat: 25.1972, lng: 55.2744, name: 'Dubai' },
  { lat: 1.3521, lng: 103.8198, name: 'Singapore' },
  { lat: 52.3676, lng: 4.9041, name: 'Amsterdam' },
  { lat: 50.0755, lng: 14.4378, name: 'Prague' },
  { lat: 34.0522, lng: -118.2437, name: 'Los Angeles' },
  { lat: 30.2672, lng: -97.7431, name: 'Austin' },
  { lat: 45.4408, lng: 12.3155, name: 'Venice' },
  { lat: 64.1466, lng: -21.9426, name: 'Reykjavik' },
  { lat: -22.9068, lng: -43.1729, name: 'Rio' },
  { lat: -34.6037, lng: -58.3816, name: 'Buenos Aires' },
  { lat: 19.4326, lng: -99.1332, name: 'Mexico City' },
  { lat: 6.5244, lng: 3.3792, name: 'Lagos' },
  { lat: 28.6139, lng: 77.2090, name: 'New Delhi' },
  { lat: 59.3293, lng: 18.0686, name: 'Stockholm' },
  { lat: 60.1699, lng: 24.9384, name: 'Helsinki' },
  { lat: 41.0082, lng: 28.9784, name: 'Istanbul' },
  { lat: 39.9163, lng: 116.3972, name: 'Beijing' },
  { lat: 31.2304, lng: 121.4737, name: 'Shanghai' },
];

export const GoogleProvider = {
  id: 'google',
  label: 'Google Street View',
  needKey: true,
  keyName: 'googleKey',

  isReady(keys) {
    return !!(keys && keys.googleKey);
  },

  async randomScene(keys) {
    const key = keys.googleKey;
    for (let i = 0; i < 10; i++) {
      const p = POINTS[Math.floor(Math.random() * POINTS.length)];
      const metaUrl = `${GOOGLE_META}?location=${p.lat},${p.lng}&key=${encodeURIComponent(key)}`;
      try {
        const r = await fetch(metaUrl);
        if (!r.ok) continue;
        const m = await r.json();
        if (m.status === 'OK' && m.location) {
          const lat = m.location.lat, lng = m.location.lng;
          const imgUrl = `${GOOGLE_IMG}?size=1280x720&location=${lat},${lng}&key=${encodeURIComponent(key)}`;
          return {
            lat, lng,
            meta: { imgUrl, name: p.name },
            provider: 'google',
          };
        }
      } catch (e) {
        console.warn('[google] attempt', i, e.message);
      }
    }
    throw new Error('Google Street View 10 次重试均失败');
  },

  render(ctx) {
    const { container, scene, keys } = ctx;
    container.innerHTML = '';
    const img = document.createElement('img');
    img.src = scene.meta.imgUrl;
    img.alt = 'Google 街景';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    container.appendChild(img);
    const tip = document.createElement('div');
    tip.style.cssText = 'position:absolute;bottom:8px;left:8px;background:#0009;color:#fff;padding:4px 8px;border-radius:4px;font-size:12px;';
    tip.textContent = '街景由 Google Street View 提供';
    container.appendChild(tip);
  },
};
