// 快手去广告（移植自 son.zhiaon.top「快手去广告」/ Servant9527 的 Surge 模块）
// - request 阶段：把几个广告/推广接口直接回成 {}
// - response 阶段：删掉开屏广告配置、侧栏多余入口、直播 banner、信息流广告、个人页推荐、私信推荐会话

var MOCK_PATTERNS = [
  /\/rest\/n\/nearby\/widget\/info(\?|$)/i,
  /\/rest\/n\/taskCenter\/task\/report(\?|$)/i,
  /\/rest\/n\/ad\//i,
  /\/rest\/n\/live\/feed\/info\/simplelive\/card(\?|$)/i
];

var KEEP_SIDEBAR_TITLES = [
  "设置", "历史记录", "草稿箱", "我的钱包", "小程序",
  "未成年人模式", "官方客服", "内容偏好", "离线模式",
  "稍后再看", "举报中心", "挂件"
];

function urlOf() {
  try {
    if (typeof $request !== "undefined" && $request && $request.url) return String($request.url);
  } catch (e) {}
  try {
    if (typeof $response !== "undefined" && $response && $response.url) return String($response.url);
  } catch (e) {}
  return "";
}

function isEmptyResponse() {
  return typeof $response === "undefined" || !$response;
}

function handleRequest(url) {
  for (var i = 0; i < MOCK_PATTERNS.length; i++) {
    if (MOCK_PATTERNS[i].test(url)) {
      $done({
        response: {
          status: 200,
          headers: { "Content-Type": "application/json" },
          body: "{}"
        }
      });
      return true;
    }
  }
  // 命中 response 脚本但误进入 request 阶段：放行
  return false;
}

function handleResponse(url) {
  var body = null;
  try { body = $response.body; } catch (e) { body = null; }
  if (typeof body !== "string" || !body) { $done({}); return; }
  var json = null;
  try { json = JSON.parse(body); } catch (e) { $done({}); return; }
  if (!json || typeof json !== "object") { $done({}); return; }

  try {
    if (/\/rest\/system\/startup\?/i.test(url)) {
      delete json.reskinConfig;
      var s = json.sidebarExSquareStyle;
      if (s && typeof s === "object") {
        delete s.moreList;
        delete s.topList;
        if (Array.isArray(s.commonlyUsedList)) {
          s.commonlyUsedList = s.commonlyUsedList.filter(function (item) {
            return item && KEEP_SIDEBAR_TITLES.indexOf(item.title) >= 0;
          });
        }
      }
    } else if (/\/rest\/n\/live\/feed\/square\/refresh\?/i.test(url)) {
      if (json.data && typeof json.data === "object") delete json.data.banners;
    } else if (/\/rest\/n\/feed\/(selection|selectionFast)\?/i.test(url)) {
      if (Array.isArray(json.feeds)) {
        json.feeds = json.feeds.filter(function (f) { return !(f && f.ad); });
      }
    } else if (/\/rest\/n\/user\/profile\/v2\?/i.test(url)) {
      delete json.postRecommends;
    } else if (/\/rest\/im\/wd\/top\/navigation\/getRecommendedSession\?/i.test(url)) {
      if (json.data && typeof json.data === "object") delete json.data.operationRecommendationList;
    }
  } catch (e) {
    // 修改失败就原样放行
  }

  $done({ body: JSON.stringify(json) });
}

try {
  var url = urlOf();
  if (!url) {
    $done({});
  } else if (isEmptyResponse()) {
    if (!handleRequest(url)) $done({});
  } else {
    handleResponse(url);
  }
} catch (e) {
  $done({});
}
