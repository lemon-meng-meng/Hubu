// 户部 - Leaflet 地图组件
//
// 使用 Leaflet + OpenStreetMap 瓦片
//   - 地图底图：使用 OSM.org.cn 的瓦片造福国内玩家访问
//   - 也提供 Standard OSM 作为备选，可在【设置】选择底图
//
// 提供：
//   createMap(container, opts)
//   setGuessMode(map) -> 用户点击地图标注猜测，返回最新 guess
//   revealResult(map, guess, truth) -> 显示正确位置 + 连线 + popup距离

import { haversineKm, formatDistance } from '../data/scoring.js';

const TILES = {
  'osm-china': { url: 'https://tile.openstreetmap.org.cn/{z}/{x}/{y}.png', label: 'OSM China', maxZoom: 19, attribution: 'OSM China' },
  'osm':       { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', label: 'OpenStreetMap', maxZoom: 19, attribution: '© OSM' },
  'osm-cyclreender': { url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', label: 'CyclOSM', maxZoom: 19, attribution: 'CyclOSM' },
};

export function createMap(container, opts = {}) {
  if (!window.L) {
    container.innerHTML = '<div style="padding:20px;">地图库 Leaflet 未加载</div>';
    return null;
  }
  const L = window.L;
  container.innerHTML = '';
  const map = L.map(container, { worldCopyJump: true, minZoom: 2, zoomControl: true }).setView([20, 0], 2);
  const t = TILES[opts.tileset || 'osm-china'] || TILES['osm-china'];
  L.tileLayer(t.url, { maxZoom: t.maxZoom, attribution: t.attributions || t.attribution }).addTo(map);
  map._hubuLayers = { guess: null, truth: null, line: null, marker: null };

  // 地图在容器尺寸变化时需要 invalidateSize 才能正确重绘。
  // 在游戏页中，容器（.hubu-map-wrap）会在鼠标 hover 时由 CSS 改变宽高，
  // 这里通过 ResizeObserver 自动适配，玩家拖入/移出地图时无需手动处理。
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      try { map.invalidateSize({ animate: false }); } catch (_) {}
    });
    ro.observe(container);
    map._hubuRO = ro;
  }
  return map;
}

// 在某些情况下需要手动触发尺寸刷新（例如开局后立刻显示）
export function refreshMapSize(map) {
  if (map && typeof map.invalidateSize === 'function') {
    try { map.invalidateSize({ animate: false }); } catch (_) {}
  }
}

export function bindGuessClick(map, cb) {
  const L = window.L;
  if (!map || !L) return;
  map.on('click', (e) => {
    if (map._hubuLayers.guess) map.removeLayer(map._hubuLayers.guess);
    const m = L.marker(e.latlng, { draggable: true }).addTo(map);
    m.bindPopup('你的猜测<br>可拖动调整').openPopup();
    m.on('dragend', () => cb(m.getLatLng()));
    map._hubuLayers.guess = m;
    cb(e.latlng);
  });
}

export function getGuess(map) {
  return map._hubuLayers.guess ? map._hubuLayers.guess.getLatLng() : null;
}

export function revealResult(map, guess, truth) {
  const L = window.L;
  if (!map || !L) return null;
  // 清掉上一次的展示
  ['truth', 'line'].forEach((k) => {
    if (map._hubuLayers[k]) map.removeLayer(map._hubuLayers[k]);
  });
  if (!guess || !truth) return null;
  const dist = haversineKm(guess, truth);
  const t = L.marker(truth, { icon: L.divIcon({ className: 'hubu-truth', html: '📍', iconSize: [28, 28] }) }).addTo(map);
  t.bindPopup('正确位置<br>距离 ' + formatDistance(dist)).openPopup();
  const line = L.polyline([guess, truth], { color: '#e23', weight: 2, dashArray: '6 6' }).addTo(map);
  map._hubuLayers.truth = t;
  map._hubuLayers.line = line;
  // 视图缩到两点 overlay 范围
  map.fitBounds(L.latLngBounds([guess, truth]).pad(0.3), { animate: true });
  return dist;
}

export function resetMap(map) {
  const L = window.L;
  if (!map || !L) return;
  ['guess', 'truth', 'line'].forEach((k) => {
    if (map._hubuLayers[k]) { map.removeLayer(map._hubuLayers[k]); map._hubuLayers[k] = null; }
  });
  map.setView([20, 0], 2);
}
