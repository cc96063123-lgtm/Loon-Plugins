// 小黑盒登录态捕获 - Loon http-request 脚本
// 作用：从小黑盒 App 发往 api.xiaoheihe.cn 的请求里提取登录 Cookie 与设备信息，
//       保存到 Loon 的持久化存储（heybox_auth_v1），供 heybox_sign.js 每日签到使用。
// 只读请求头/URL，不修改任何请求。

(function () {
  try {
    if (typeof $request === "undefined" || !$request) { $done({}); return; }

    var SK = "heybox_auth_v1";
    var headers = $request.headers || {};
    var cookie = "";
    for (var k in headers) {
      if (k.toLowerCase() === "cookie") { cookie = headers[k] || ""; break; }
    }
    if (!cookie) { $done({}); return; }

    var url = $request.url || "";
    var query = {};
    var qi = url.indexOf("?");
    if (qi >= 0) {
      var segs = url.slice(qi + 1).split("&");
      for (var i = 0; i < segs.length; i++) {
        var eq = segs[i].indexOf("=");
        if (eq > 0) {
          var qk = segs[i].slice(0, eq);
          var qv = segs[i].slice(eq + 1);
          try { qv = decodeURIComponent(qv); } catch (e) {}
          query[qk] = qv;
        }
      }
    }

    var cookies = {};
    var parts = cookie.split(";");
    for (i = 0; i < parts.length; i++) {
      var p = parts[i].indexOf("=");
      if (p > 0) cookies[parts[i].slice(0, p).trim()] = parts[i].slice(p + 1).trim();
    }

    var old = null;
    try { old = $persistentStore.read(SK); } catch (e) { old = null; }
    var prev = {};
    if (old) { try { prev = JSON.parse(old) || {}; } catch (e) { prev = {}; } }

    var auth = {
      pkey: cookies["pkey"] || "",
      tokenid: cookies["x_xhh_tokenid"] || "",
      heybox_id: cookies["x_heybox_id"] || query["heybox_id"] || prev.heybox_id || "",
      device_id: query["device_id"] || prev.device_id || ""
    };

    if (auth.pkey && auth.tokenid && auth.heybox_id && auth.device_id) {
      var next = JSON.stringify(auth);
      if (next !== old) {
        $persistentStore.write(next, SK);
        console.log("小黑盒登录态已保存 heybox_id=" + auth.heybox_id);
      }
    }
  } catch (e) {
    console.log("heybox_cookie.js error: " + e);
  }
  $done({});
})();
