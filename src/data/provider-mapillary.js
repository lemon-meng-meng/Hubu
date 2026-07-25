// Mapillary 数据源
//
// 实现：
//   - 使用 Mapillary v4 Graph API (graph.mapillary.com)
//   - 采用"全球随机纬度带 + bbox 序列影像"方式，比 tile 正则更稳：
//       GET /images?fields=id,geometry,thumb_2048_url,thumb_original_url,camera_type
//               &bbox=minx,miny,maxx,maxy&limit=500
//     返回 { data: [{ id, geometry:{coordinates:[lng,lat]}, thumb_2048_url, ... }] }
//   - 在全球随机一个不大不小的 bbox 范围里查；如果命中数 >0 就随机选一张
//   - 若该 bbox 没数据，逐步放大或换区域，最多重试 6 次
//
// 文档: https://www.mapillary.com/developer/api-documentation
// Token：https://www.mapillary.com/dashboard/developers

const GRAPH_BASE = 'https://graph.mapillary.com';

// 把 bbox 中心点设置在常见陆地带，bbox 半径约 0.2~0.5 度
function randomPointInLandBand() {
  // 70% 在常见有人活动的纬度带，30% 全球
  let lat;
  if (Math.random() < 0.75) {
    // 陆地普遍分布在 [-50, 60]
    lat = -50 + Math.random() * 110;
  } else {
    lat = -80 + Math.random() * 160;
  }
  const lng = -180 + Math.random() * 360;
  return { lat, lng };
}

function bboxAround(lat, lng, half) {
  return `${lng - half},${lat - half},${lng + half},${lat + half}`;
}

export const MapillaryProvider = {
  id: 'mapillary',
  label: 'Mapillary',
  needKey: true,
  keyName: 'mapillaryToken',

  isReady(keys) {
    return !!(keys && keys.mapillaryToken);
  },

  async randomScene(keys) {
    const token = keys.mapillaryToken;
    if (!token) throw new Error('Mapillary token 缺失');

    // 多次重试，逐步放大 bbox
    for (let attempt = 0; attempt < 8; attempt++) {
      const half = 0.1 + attempt * 0.25; // 0.1 -> 1.85 度
      const { lat, lng } = randomPointInLandBand();
      const bbox = bboxAround(lat, lng, half);
      const url =
        `${GRAPH_BASE}/images` +
        `?fields=id,geometry,thumb_2048_url,thumb_original_url,thumb_1024_url,camera_type` +
        `&bbox=${encodeURIComponent(bbox)}&limit=500` +
        `&access_token=${encodeURIComponent(token)}`;
      try {
        const resp = await fetch(url);
        if (!resp.ok) {
          if (resp.status === 401 || resp.status === 403) {
            throw new Error('Mapillary token 无效或无权限');
          }
          continue;
        }
        const json = await resp.json();
        const arr = (json && json.data) || [];
        if (arr.length === 0) continue;
        // 过滤出有坐标且有缩略图 URL 的条目
        const valid = arr.filter(
          (it) => it && it.geometry && it.geometry.coordinates && (it.thumb_2048_url || it.thumb_original_url || it.thumb_1024_url)
        );
        if (valid.length === 0) continue;
        const pick = valid[Math.floor(Math.random() * valid.length)];
        const coords = pick.geometry.coordinates;
        const lng2 = coords[0];
        const lat2 = coords[1];
        const imgUrl = pick.thumb_2048_url || pick.thumb_1024_url || pick.thumb_original_url;
        return {
          lat: lat2,
          lng: lng2,
          meta: {
            imageId: pick.id,
            cameraType: pick.camera_type,
            imgUrl,
          },
          provider: 'mapillary',
        };
      } catch (e) {
        if (e.message && e.message.includes('token 无效')) throw e;
        console.warn('[mapillary] attempt', attempt, e.message);
      }
    }
    throw new Error('Mapillary 多次重试仍未取到街景（可能 token 限流或网络问题）');
  },

  // 渲染：尝试用 mapillary-js（CDN 引入），否则回退为静态缩略图
  render(ctx) {
    const { container, scene, keys } = ctx;
    container.innerHTML = '';
    if (window.mapillary && scene.meta.imageId) {
      try {
        // mapillary-js 要求容器有定位的 id
        if (!container.id) container.id = 'hubu-st-' + Date.now();
        const viewer = new window.mapillary.Viewer({
          accessToken: keys.mapillaryToken,
          container: container.id,
          imageId: scene.meta.imageId,
        });
        // 实时把当前朝向报给指南针（compass.setBearing(deg)）
        if (ctx.onBearing && typeof viewer.on === 'function') {
          const onPosition = (e) => {
            try {
              const b = e && (e.bearing != null ? e.bearing : (e.position && e.position.bearing));
              if (typeof b === 'number') ctx.onBearing(b);
            } catch (_) {}
          };
          viewer.on('position', onPosition);
        }
        ctx._cleanup = () => {
          try {
            if (typeof viewer.off === 'function') viewer.off('position');
          } catch (_) {}
          try { viewer.destroy(); } catch (_) {}
        };
        return;
      } catch (e) {
        console.warn('[mapillary] viewer init failed, fallback to image', e);
      }
    }
    // 静态图回退
    const img = document.createElement('img');
    img.src = scene.meta.imgUrl;
    img.alt = 'Mapillary 街景';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    container.appendChild(img);
    const tip = document.createElement('div');
    tip.style.cssText = 'position:absolute;bottom:8px;left:8px;background:#0009;color:#fff;padding:4px 8px;border-radius:4px;font-size:12px;';
    tip.textContent = '街景由 Mapillary 提供 · 静态预览';
    container.appendChild(tip);
  },
};
