// 户部 - 评分与测距
//
// 距离：Haversine 公式（球面）
// 得分：参考 GeoGuessr 的曲线，5000 分为满分（精确命中），分数随距离指数衰减
//   score = round(5000 * exp(-d / 2000))
//   d 单位 km，<0.2km 视为命中
//   移动 GeoGuessr 实际门限上更宽容，我们用一个稍微宽松一点的曲线

export function haversineKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  return R * c;
}

function toRad(x) { return (x * Math.PI) / 180; }

export function scoreFor(distanceKm) {
  if (distanceKm < 0.2) return 5000;
  const s = 5000 * Math.exp(-distanceKm / 2000);
  return Math.max(0, Math.round(s));
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} 米`;
  if (km < 100) return `${km.toFixed(2)} 公里`;
  if (km < 1000) return `${km.toFixed(0)} 公里`;
  return `${(km / 1000).toFixed(2)} 千公里`;
}
