// 户部 - 简易多语言支持（中/英）
const lang = {
  'zh': {
    'appTitle': '户部',
    'appSubtitle': '走遍天下，定位一方',
    'introText': '欢迎来到免费的图寻游戏【户部】。开始前，请先到【设置】中配置至少一个街景数据源的 API。',
    'mapillaryHint': '推荐优先配置 Mapillary（注册并获取 access token 即可）；也可接入 OpenStreetMap 系派生街景（Mapilio / KartaView 等）；Google Street View 作为备用。',
    'goToSettings': '前往设置',
    'howToGetToken': '如何获取 Mapillary Token？',
    'tokenGuide': '登陆 Mapillary -> 右上头像 -> Developers -> Register an application -> 填写应用名，得到 client access token（格式 MLY|...），粘到设置页对应输入框即可。',
    'settingsTitle': '设置 · 数据源 API Key',
    'settingsTip': '至少配置 1 个即可开局；配置 2 个或更多，引擎会每回合随机选用其一，并在某个源失败时自动回退。',
    'mapillaryToken': 'Mapillary Access Token',
    'mapillaryLink': 'mapillary.com/dashboard/developers',
    'osmTemplate': 'OpenStreetMap 系（可选自定义模板）',
    'osmTemplatePlaceholder': 'https://your-endpoint/random?key={key}  返回 {lat,lng,url}',
    'osmKeyPlaceholder': '（若模板使用 {key} 才需要）',
    'googleKey': 'Google Street View API Key',
    'mapTileset': '地图底图',
    'tilesetOsmChina': 'OSM China (tile.openstreetmap.org.cn)',
    'tilesetOsm': 'OpenStreetMap 标准',
    'tilesetCycl': 'CyclOSM',
    'tilesetHint': '国内访问首选 OSM China',
    'glassEnable': '启用液态玻璃',
    'glassHint': '关闭后界面退化为半透明暗板',
    'glassColor': '玻璃颜色',
    'glassGradient': '是否渐变（外深内淡）',
    'glassGradientHint': '关闭后整面玻璃只用纯色，无径向渐变',
    'saveAndBack': '保存并返回',
    'backWithoutSave': '不保存返回',
    'statusAvailable': '可用数据源',
    'gameHud': '第 {round}/{max} 回合  ·  累计 {total} 分',
    'providerLabel': '本回街景源：{provider}',
    'submitGuess': '提交猜测',
    'nextRound': '下一回合',
    'resultDistance': '距离正确位置 <b>{dist}</b>',
    'resultScore': '本回合得分 <b>{score}</b> · 累计 <b>{total}</b>',
    'finalTitle': '本局结束',
    'finalScore': '累计总分：b>{total}</b> / {max}',
    'loadingScene': '正在抽取街景…',
    'guessPrompt': '请先在地图上点击标注你的猜测',
    'renderFailed': '渲染失败：{msg}',
    'sourceFailed': '获取街景失败：{msg}',
    'language': '语言',
    'fontSwitch': '字体',
  },
  'en': {
    'appTitle': 'Hubu',
    'appSubtitle': 'Travel the world, locate a place',
    'introText': 'Welcome to the free geo-guessing game Hubu. Before starting, please go to [Settings] and configure at least one street view data source API.',
    'mapillaryHint': 'Recommended: Mapillary (register for an access token); also supports OpenStreetMap-derived sources (Mapilio / KartaView) and Google Street View as a backup.',
    'goToSettings': 'Go to Settings',
    'howToGetToken': 'How to get Mapillary Token?',
    'tokenGuide': 'Log in to Mapillary -> top-right avatar -> Developers -> Register an application -> enter app name, get client access token (format MLY|...), then paste into the settings input.',
    'settingsTitle': 'Settings · Data Source API Key',
    'settingsTip': 'Configure at least 1 source to start; with 2+ sources, the engine randomly selects one each round and falls back on failure.',
    'mapillaryToken': 'Mapillary Access Token',
    'mapillaryLink': 'mapillary.com/dashboard/developers',
    'osmTemplate': 'OpenStreetMap (optional custom template)',
    'osmTemplatePlaceholder': 'https://your-endpoint/random?key={key}  returns {lat,lng,url}',
    'osmKeyPlaceholder': '(Only needed if template uses {key})',
    'googleKey': 'Google Street View API Key',
    'mapTileset': 'Map Tileset',
    'tilesetOsmChina': 'OSM China (tile.openstreetmap.org.cn)',
    'tilesetOsm': 'OpenStreetMap Standard',
    'tilesetCycl': 'CyclOSM',
    'tilesetHint': 'Best for users in China',
    'glassEnable': 'Enable liquid glass',
    'glassHint': 'When off, the UI degrades to a semi-transparent dark panel',
    'glassColor': 'Glass color',
    'glassGradient': 'Gradient (deep outside, light inside)',
    'glassGradientHint': 'When off, the glass uses pure color without radial gradient',
    'saveAndBack': 'Save & Back',
    'backWithoutSave': 'Back (no save)',
    'statusAvailable': 'Available sources',
    'gameHud': 'Round {round}/{max}  ·  Total {total} pts',
    'providerLabel': 'This round source: {provider}',
    'submitGuess': 'Submit Guess',
    'nextRound': 'Next Round',
    'resultDistance': 'Distance to true location <b>{dist}</b>',
    'resultScore': 'This round score <b>{score}</b> · Total <b>{total}</b>',
    'finalTitle': 'Game Over',
    'finalScore': 'Total score: <b>{total}</b> / {max}',
    'loadingScene': 'Fetching street scene…',
    'guessPrompt': 'Please click on the map to mark your guess',
    'renderFailed': 'Render failed: {msg}',
    'sourceFailed': 'Scene fetch failed: {msg}',
    'language': 'Language',
    'fontSwitch': 'Font',
  }
};

let currentLang = 'zh';

export function setLang(l) {
  if (lang[l]) currentLang = l;
}

export function t(key, vars = {}) {
  let text = (lang[currentLang] && lang[currentLang][key]) || (lang['zh'][key]) || key;
  for (const [k, v] of Object.entries(vars)) {
    text = text.replace(new RegExp('{' + k + '}', 'g'), String(v));
  }
  return text;
}

export function getLang() { return currentLang; }
