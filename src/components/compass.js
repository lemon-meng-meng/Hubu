// 户部 - 指南针组件
//
// 思路：
//   - 街景提供方有可能向我们报"朝向角"（Mapillary 的 viewer 会触发 bearing 事件），
//     也可能没有（如 Google/OSM 静态图）。在没有实时姿态的情况下，我们把指南针
//     当作一个静态罗盘显示"上=北"，并允许用户手动旋转来给方向感。
//   - 这里给出两套可独立使用的 API：
//       createCompass(container) -> { el, setBearing(deg), destroy() }
//       简单罗盘，监听 .hubu-compass 容器，绘制 N/E/S/W 与指针。
//
// 朝向来源（可后续在 game.js 接入到 Mapillary Viewer 的 'position' / 'bearing' 事件）：

export function createCompass(container) {
  const wrap = document.createElement('div');
  wrap.className = 'hubu-compass';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="hubu-compass-ring"></div>
    <div class="hubu-compass-needle" data-needle>
      <div class="hubu-compass-n"></div>
      <div class="hubu-compass-s"></div>
    </div>
    <div class="hubu-compass-label" data-label>N</div>
  `;
  container.appendChild(wrap);

  let bearing = 0; // 度；0 = 朝北，90=东，180=南，270=西

  function setBearing(deg) {
    bearing = ((deg % 360) + 360) % 360;
    const needle = wrap.querySelector('[data-needle]');
    if (needle) needle.style.transform = `rotate(${-bearing}deg)`;
    // 标签：显示当前向的方位字母
    const label = wrap.querySelector('[data-label]');
    if (label) label.textContent = directionLetter(bearing);
  }

  function directionLetter(d) {
    // 沿街景 POV 当前朝向所在罗盘方位
    if (d < 22.5 || d >= 337.5) return 'N';
    if (d < 67.5) return 'NE';
    if (d < 112.5) return 'E';
    if (d < 157.5) return 'SE';
    if (d < 202.5) return 'S';
    if (d < 247.5) return 'SW';
    if (d < 292.5) return 'W';
    return 'NW';
  }

  function destroy() {
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
  }

  setBearing(0);
  return { el: wrap, setBearing, destroy };
}
