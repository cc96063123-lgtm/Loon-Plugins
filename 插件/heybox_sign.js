// 小黑盒每日自动签到 - Loon cron 脚本
// 配合同仓库的 heybox_cookie.js 使用：打开小黑盒 App 后自动保存登录态，每天定时签到
// 说明：签到请求按 Android 1.3.402 的签名协议在本地生成签名，服务端仍然接受
// 作者：cc96063123-lgtm  https://github.com/cc96063123-lgtm/Loon-Plugins

var HEYBOX_STORE_KEY = "heybox_auth_v1";
var HEYBOX_LAST_KEY = "heybox_last_result";
var HEYBOX_API = "https://api.xiaoheihe.cn";
var HEYBOX_UA = "xiaoheihe/1.3.408 (com.max.xiaoheihe; build:1939; iOS 27.0.1) Alamofire/5.9.0";
var HEYBOX_APP_VERSION = "1.3.408";
var HEYBOX_APP_BUILD = "1939";
var HEYBOX_OS_VERSION = "27.0.1";

// ---------------- BigInt 64-bit helpers ----------------
var U64_MASK = BigInt("0xffffffffffffffff");

function u64From(bytes, off) {
  var v = BigInt(0);
  for (var i = 0; i < 8; i++) {
    v = (v << BigInt(8)) | BigInt(bytes[off + i]);
  }
  return v;
}

function u64To(bytes, off, v) {
  for (var i = 7; i >= 0; i--) {
    bytes[off + i] = Number(v & BigInt(255));
    v = v >> BigInt(8);
  }
}

function ror64(x, bits) {
  return ((x >> BigInt(bits)) | (x << BigInt(64 - bits))) & U64_MASK;
}

// ---------------- SHA-512 核心（标准 / 小黑盒定制） ----------------
var K512_CUSTOM = [
  BigInt("0x428a2f98d728ae22"), BigInt("0x7137449123ef65cd"), BigInt("0xb5c0fbcfec4d3b2f"), BigInt("0xe9b5dba58189dbbc"),
  BigInt("0x3956c25bf348b538"), BigInt("0x59f111f1b605d019"), BigInt("0x923f82a4af194f9b"), BigInt("0xab1c5ed5da6d8118"),
  BigInt("0xd807aa98a3030242"), BigInt("0x12835b0145706fbe"), BigInt("0x243185be4ee4b28c"), BigInt("0x550c7dc3d5ffb4e2"),
  BigInt("0x72be5d74f27b896f"), BigInt("0x80deb1fe3b1696b1"), BigInt("0x9bdc06a725c71235"), BigInt("0xc19bf174cf692694"),
  BigInt("0xe49b69c19ef14ad2"), BigInt("0xefbe4786384f25e3"), BigInt("0xfc19dc68b8cd5b5"), BigInt("0x240ca1cc77ac9c65"),
  BigInt("0x2de92c6f592b0275"), BigInt("0x4a7484aa6ea6e483"), BigInt("0x5cb0a9dcbd41fbd4"), BigInt("0x76f988da831153b5"),
  BigInt("0x983e5152ee66dfab"), BigInt("0xa831c66d2db43210"), BigInt("0xb00327c898fb213f"), BigInt("0xbf597fc7beef0ee4"),
  BigInt("0xc6e00bf33da88fc2"), BigInt("0xd5a79147930aa725"), BigInt("0x6ca6351e003826f"), BigInt("0x142929670a0e6e70"),
  BigInt("0x27b70a8546d22ffc"), BigInt("0x2e1b21385c26c926"), BigInt("0x4d2c6dfc5ac42aed"), BigInt("0x53380d139d95b3df"),
  BigInt("0x650a73548baf63de"), BigInt("0x766a0abb3c77b2a8"), BigInt("0x81c2c92e47edaee6"), BigInt("0x92722c851482353b"),
  BigInt("0xa2bfe8a14cf10364"), BigInt("0xa81a664bbc423001"), BigInt("0xc24b8b70d0f89791"), BigInt("0xc76c51a30654be30"),
  BigInt("0xd192e819d6ef5218"), BigInt("0xd69906245565a910"), BigInt("0xf40e35855771202a"), BigInt("0x106aa07032bbd1b8"),
  BigInt("0x19a4c116b8d2d0c8"), BigInt("0x1e376c085141ab53"), BigInt("0x2748774cdf8eeb99"), BigInt("0x34b0bcb5e19b48a8"),
  BigInt("0x391c0cb3c5c95a63"), BigInt("0x4ed8aa4ae3418acb"), BigInt("0x5b9cca4f7763e373"), BigInt("0x682e6ff3d6b2b8a3"),
  BigInt("0x748f82ee5defb2fc"), BigInt("0x78a5636f43172f60"), BigInt("0x84c87814a1f0ab72"), BigInt("0x8cc702081a6439ec"),
  BigInt("0x7ba0ea2d98160007"), BigInt("0x7eabf2d0c21f964a"), BigInt("0x8dbe8d038b409545"), BigInt("0x90bb1721582e8285"),
  BigInt("0x99a2ad45936d4e61"), BigInt("0x9f86e289fe03e73a"), BigInt("0xa84c4472faa9a82f"), BigInt("0xb3df34fce89e0532"),
  BigInt("0xb99bb8d7b173534f"), BigInt("0xbc76cbab1aea1f9c"), BigInt("0xc226a69a780f3cc3"), BigInt("0xd304f19aa233957d"),
  BigInt("0xde1be20a212129dd"), BigInt("0xe39bb43755141950"), BigInt("0xee84927cea48ddd2"), BigInt("0xf3edd2773c523b67"),
  BigInt("0xfbfdfe53a8d32f2a"), BigInt("0xbee2c7ab77e9e25"), BigInt("0xe90181cf1b09e56"), BigInt("0x25f57204c725bed8"),
];

var K512_STD = [
  BigInt("0x428a2f98d728ae22"), BigInt("0x7137449123ef65cd"), BigInt("0xb5c0fbcfec4d3b2f"), BigInt("0xe9b5dba58189dbbc"),
  BigInt("0x3956c25bf348b538"), BigInt("0x59f111f1b605d019"), BigInt("0x923f82a4af194f9b"), BigInt("0xab1c5ed5da6d8118"),
  BigInt("0xd807aa98a3030242"), BigInt("0x12835b0145706fbe"), BigInt("0x243185be4ee4b28c"), BigInt("0x550c7dc3d5ffb4e2"),
  BigInt("0x72be5d74f27b896f"), BigInt("0x80deb1fe3b1696b1"), BigInt("0x9bdc06a725c71235"), BigInt("0xc19bf174cf692694"),
  BigInt("0xe49b69c19ef14ad2"), BigInt("0xefbe4786384f25e3"), BigInt("0x0fc19dc68b8cd5b5"), BigInt("0x240ca1cc77ac9c65"),
  BigInt("0x2de92c6f592b0275"), BigInt("0x4a7484aa6ea6e483"), BigInt("0x5cb0a9dcbd41fbd4"), BigInt("0x76f988da831153b5"),
  BigInt("0x983e5152ee66dfab"), BigInt("0xa831c66d2db43210"), BigInt("0xb00327c898fb213f"), BigInt("0xbf597fc7beef0ee4"),
  BigInt("0xc6e00bf33da88fc2"), BigInt("0xd5a79147930aa725"), BigInt("0x06ca6351e003826f"), BigInt("0x142929670a0e6e70"),
  BigInt("0x27b70a8546d22ffc"), BigInt("0x2e1b21385c26c926"), BigInt("0x4d2c6dfc5ac42aed"), BigInt("0x53380d139d95b3df"),
  BigInt("0x650a73548baf63de"), BigInt("0x766a0abb3c77b2a8"), BigInt("0x81c2c92e47edaee6"), BigInt("0x92722c851482353b"),
  BigInt("0xa2bfe8a14cf10364"), BigInt("0xa81a664bbc423001"), BigInt("0xc24b8b70d0f89791"), BigInt("0xc76c51a30654be30"),
  BigInt("0xd192e819d6ef5218"), BigInt("0xd69906245565a910"), BigInt("0xf40e35855771202a"), BigInt("0x106aa07032bbd1b8"),
  BigInt("0x19a4c116b8d2d0c8"), BigInt("0x1e376c085141ab53"), BigInt("0x2748774cdf8eeb99"), BigInt("0x34b0bcb5e19b48a8"),
  BigInt("0x391c0cb3c5c95a63"), BigInt("0x4ed8aa4ae3418acb"), BigInt("0x5b9cca4f7763e373"), BigInt("0x682e6ff3d6b2b8a3"),
  BigInt("0x748f82ee5defb2fc"), BigInt("0x78a5636f43172f60"), BigInt("0x84c87814a1f0ab72"), BigInt("0x8cc702081a6439ec"),
  BigInt("0x90befffa23631e28"), BigInt("0xa4506cebde82bde9"), BigInt("0xbef9a3f7b2c67915"), BigInt("0xc67178f2e372532b"),
  BigInt("0xca273eceea26619c"), BigInt("0xd186b8c721c0c207"), BigInt("0xeada7dd6cde0eb1e"), BigInt("0xf57d4f7fee6ed178"),
  BigInt("0x06f067aa72176fba"), BigInt("0x0a637dc5a2c898a6"), BigInt("0x113f9804bef90dae"), BigInt("0x1b710b35131c471b"),
  BigInt("0x28db77f523047d84"), BigInt("0x32caab7b40c72493"), BigInt("0x3c9ebe0a15c9bebc"), BigInt("0x431d67c49c100d4c"),
  BigInt("0x4cc5d4becb3e42b6"), BigInt("0x597f299cfc657e2a"), BigInt("0x5fcb6fab3ad6faec"), BigInt("0x6c44198c4a475817")
];

var IV512 = [BigInt("0x6a09e667f3bcc908"), BigInt("0xbb67ae8584caa73b"), BigInt("0x3c6ef372fe94f82b"), BigInt("0xa54ff53a5f1d36f1"), BigInt("0x510e527fade682d1"), BigInt("0x9b05688c2b3e6c1f"), BigInt("0x1f83d9abfb41bd6b"), BigInt("0x5be0cd19137e2179")];

var SHA_STD = {
  S0: function (x) { return ror64(x, 28) ^ ror64(x, 34) ^ ror64(x, 39); },
  S1: function (x) { return ror64(x, 14) ^ ror64(x, 18) ^ ror64(x, 41); },
  s0: function (x) { return ror64(x, 1) ^ ror64(x, 8) ^ (x >> BigInt(7)); },
  s1: function (x) { return ror64(x, 19) ^ ror64(x, 61) ^ (x >> BigInt(6)); },
  ch: function (x, y, z) { return (x & y) ^ ((U64_MASK ^ x) & z); },
  maj: function (x, y, z) { return (x & y) ^ (x & z) ^ (y & z); }
};

var SHA_CUSTOM = {
  S0: function (x) { return ror64(x, 21) ^ ror64(x, 31) ^ ror64(x, 39); },
  S1: function (x) { return ror64(x, 14) ^ ror64(x, 18) ^ ror64(x, 41); },
  s0: function (x) { return ror64(x, 1) ^ ror64(x, 8) ^ (x >> BigInt(7)); },
  s1: function (x) { return ror64(x, 38) ^ ror64(x, 55) ^ (x >> BigInt(6)); },
  ch: function (x, y, z) { return (x & (y ^ z)) ^ y; },
  maj: function (x, y, z) { return (x & (y | z)) | (y & z); }
};

function sha512Core(data, F, K) {
  var len = data.length;
  var size = Math.ceil((len + 1 + 16) / 128) * 128;
  var padded = new Uint8Array(size);
  padded.set(data);
  padded[len] = 0x80;
  var bits = BigInt(len) * BigInt(8);
  u64To(padded, size - 16, bits >> BigInt(64));
  u64To(padded, size - 8, bits & U64_MASK);
  var h = IV512.slice();
  var W = new Array(80);
  for (var off = 0; off < size; off += 128) {
    for (var i = 0; i < 16; i++) W[i] = u64From(padded, off + i * 8);
    for (i = 16; i < 80; i++) {
      W[i] = (F.s1(W[i - 2]) + W[i - 7] + F.s0(W[i - 15]) + W[i - 16]) & U64_MASK;
    }
    var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
    for (i = 0; i < 80; i++) {
      var t1 = (hh + F.S1(e) + F.ch(e, f, g) + K[i] + W[i]) & U64_MASK;
      var t2 = (F.S0(a) + F.maj(a, b, c)) & U64_MASK;
      hh = g; g = f; f = e; e = (d + t1) & U64_MASK;
      d = c; c = b; b = a; a = (t1 + t2) & U64_MASK;
    }
    h[0] = (h[0] + a) & U64_MASK; h[1] = (h[1] + b) & U64_MASK;
    h[2] = (h[2] + c) & U64_MASK; h[3] = (h[3] + d) & U64_MASK;
    h[4] = (h[4] + e) & U64_MASK; h[5] = (h[5] + f) & U64_MASK;
    h[6] = (h[6] + g) & U64_MASK; h[7] = (h[7] + hh) & U64_MASK;
  }
  var out = new Uint8Array(64);
  for (i = 0; i < 8; i++) u64To(out, i * 8, h[i]);
  return out;
}

function hmacSha512(keyBytes, msgBytes, F, padIn, padOut, K) {
  var key = keyBytes;
  if (key.length > 128) key = sha512Core(key, F, K);
  var ipad = new Uint8Array(128), opad = new Uint8Array(128);
  for (var i = 0; i < 128; i++) {
    var kb = i < key.length ? key[i] : 0;
    ipad[i] = (kb ^ padIn) & 255;
    opad[i] = (kb ^ padOut) & 255;
  }
  var inner = new Uint8Array(128 + msgBytes.length);
  inner.set(ipad); inner.set(msgBytes, 128);
  var innerHash = sha512Core(inner, F, K);
  var outer = new Uint8Array(128 + 64);
  outer.set(opad); outer.set(innerHash, 128);
  return sha512Core(outer, F, K);
}

// ---------------- 字节工具 ----------------
function utf8Bytes(str) {
  var out = [];
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
}

function bytesToHexLower(bytes) {
  var s = "";
  for (var i = 0; i < bytes.length; i++) {
    var h = bytes[i].toString(16);
    s += h.length < 2 ? "0" + h : h;
  }
  return s;
}

function hex8(v) {
  var s = (v >>> 0).toString(16).toUpperCase();
  while (s.length < 8) s = "0" + s;
  return s;
}

function crc32Reflected(bytes, poly) {
  var crc = 0xffffffff;
  for (var i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (var j = 0; j < 8; j++) crc = (crc >>> 1) ^ ((crc & 1) ? poly : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function eE2(input) {
  var b = utf8Bytes(input);
  var n = Math.min(127, b.length);
  var out = new Uint8Array(n);
  for (var i = 0; i < n; i++) {
    var c = b[i];
    var x = (c & 0x7f) ^ 0x37;
    out[i] = (x === 0 || (i + 1) % 3 === 0) ? (((c & 7) << 4) ^ 0x37) & 255 : x;
  }
  return out;
}

function eE3(input) {
  var b = eE2(input);
  var n = b.length;
  var out = new Uint8Array(n);
  for (var i = 0; i < n; i++) {
    var c = b[i];
    var x = (c & 0x7f) ^ 0x46;
    out[i] = (x === 0 || (i + 1) % 5 === 0) ? (((c & 31) << 2) ^ 0x46) & 255 : x;
  }
  return out;
}

// ---------------- 小黑盒签名 ----------------
var HEYBOX_HKEY_KEY = utf8Bytes("LFEJGJJOKCEHODNMNFIKKONFBKIHJFKB");
var HEYBOX_NONCE_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function makeNativeNonce(timeStr) {
  var d = new Date(Number(timeStr) * 1000);
  var day = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  var alpha = "";
  for (var i = 0; i < 32; i++) alpha += HEYBOX_NONCE_ALPHABET.charAt((day + 705 + i * 7) % 62);
  var nonce = "";
  for (i = 0; i < 32; i++) nonce += alpha.charAt(Math.floor(Math.random() * 32));
  return nonce;
}

// path 需带首尾斜杠（如 "/task/sign_v3/sign/"），timeStr 为秒级字符串
function heyboxSign(path, timeStr, debugInfo, osVersion, version, shaderVersion) {
  var stdDigest = hmacSha512(HEYBOX_HKEY_KEY, utf8Bytes(path + timeStr + debugInfo), SHA_STD, 0x36, 0x5c, K512_STD);
  var hkey = hex8(crc32Reflected(stdDigest, 0x88a4b5a0));

  var customDigest = hmacSha512(eE2(path + timeStr), eE3(debugInfo + osVersion + version), SHA_CUSTOM, 0x52, 0x6c, K512_CUSTOM);
  var customHex = bytesToHexLower(customDigest);
  var rnd = (shaderVersion || "14") + ":" + hex8(crc32Reflected(utf8Bytes(customHex), 0xad350290));

  return {
    _time: timeStr,
    nonce: makeNativeNonce(timeStr),
    hkey: hkey,
    _rnd: rnd
  };
}

function heyboxQuery(params) {
  var parts = [];
  for (var k in params) {
    if (params[k] === undefined || params[k] === null || params[k] === "") continue;
    parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(params[k])));
  }
  return parts.join("&");
}

// ---------------- 网络 / 工具 ----------------
function httpGet(url, headers) {
  return new Promise(function (resolve, reject) {
    if (typeof $task !== "undefined" && $task && $task.fetch) {
      $task.fetch({ url: url, method: "GET", headers: headers, timeout: 20 }).then(function (res) {
        resolve({ status: res.statusCode || res.status || 200, body: res.body || "" });
      }, function (err) {
        reject(new Error(err && (err.error || err.message) ? (err.error || err.message) : String(err)));
      });
    } else if (typeof $httpClient !== "undefined" && $httpClient) {
      $httpClient.get({ url: url, headers: headers }, function (err, res, body) {
        if (err) reject(new Error(String(err)));
        else resolve({ status: (res && res.status) || 200, body: body || "" });
      });
    } else {
      reject(new Error("当前环境不支持网络请求"));
    }
  });
}

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function notifyAndDone(title, body) {
  console.log("[" + title + "] " + body);
  if (typeof $notification !== "undefined" && $notification && $notification.post) {
    try { $notification.post(title, "", body); } catch (e) { console.log("notify error: " + e); }
  }
  try {
    $persistentStore.write(JSON.stringify({ at: new Date().toISOString(), msg: body }), HEYBOX_LAST_KEY);
  } catch (e) {}
  $done({ title: title, message: body });
}

function buildHeaders(auth) {
  return {
    "User-Agent": HEYBOX_UA,
    "Accept": "*/*",
    "Accept-Language": "zh-Hans-CN;q=1.0",
    "Referer": "http://api.maxjia.com/",
    "Cookie": "pkey=" + auth.pkey + "; x_xhh_tokenid=" + auth.tokenid
  };
}

function buildParams(auth, path, sig) {
  // 参数顺序/字段对齐 iOS App（xiaoheihe 1.3.408）真实签到请求
  return {
    _time: sig._time,
    lang: "zh-cn",
    device_info: "iPhone15Pro",
    version: HEYBOX_APP_VERSION,
    heybox_id: auth.heybox_id,
    os_type: "iOS",
    dw: "393",
    x_app: "heybox",
    _rnd: sig._rnd,
    hkey: sig.hkey,
    os_version: HEYBOX_OS_VERSION,
    device_id: auth.device_id,
    x_client_type: "mobile",
    time_zone: "Asia/Shanghai",
    nonce: sig.nonce,
    x_os_type: "iOS",
    build: HEYBOX_APP_BUILD,
    channel: "heybox"
  };
}

function signedGet(auth, path, sig) {
  var url = HEYBOX_API + path + "?" + heyboxQuery(buildParams(auth, path, sig));
  return httpGet(url, buildHeaders(auth)).then(function (res) {
    var data = null;
    try { data = JSON.parse(res.body); } catch (e) { data = null; }
    return { status: res.status, data: data, raw: res.body };
  });
}

function signOnce(auth) {
  var now = String(Math.floor(Date.now() / 1000));
  var path = "/task/sign_v3/sign";
  var sig = heyboxSign(path + "/", now, auth.device_id + auth.heybox_id, HEYBOX_OS_VERSION, HEYBOX_APP_VERSION, "14");
  return signedGet(auth, path, sig);
}

function signStateOnce(auth) {
  var now = String(Math.floor(Date.now() / 1000));
  var path = "/task/sign_v4/get_sign_state";
  var sig = heyboxSign(path + "/", now, auth.device_id + auth.heybox_id, HEYBOX_OS_VERSION, HEYBOX_APP_VERSION, "14");
  return signedGet(auth, path, sig);
}

function pollSignState(auth, attempt) {
  var delays = [2, 2, 3, 3, 5, 5, 10, 10];
  if (attempt >= delays.length) return Promise.resolve({ done: false, message: "签到请求已提交，但状态未确认，请稍后在 App 中查看" });
  return sleep(delays[attempt] * 1000).then(function () {
    return signStateOnce(auth);
  }).then(function (res) {
    var d = res.data || {};
    if (d.status !== "ok") {
      // 服务器偶发失败，继续轮询
      return pollSignState(auth, attempt + 1);
    }
    var st = d.result && d.result.state;
    if (st === "ok") {
      var pd = (d.result && d.result.popup && d.result.popup.data) || {};
      return { done: true, message: d.msg || "签到成功", coin: Number(pd.sign_in_coin || 0), exp: Number(pd.sign_in_exp || 0) };
    }
    if (st === "ignore") return { done: true, message: "今日已签到" };
    return pollSignState(auth, attempt + 1);
  }, function (err) {
    // 网络层失败（如 Request timeout）：不直接失败，继续下一轮轮询
    console.log("[小黑盒] get_sign_state 网络错误，继续轮询: " + (err && err.message ? err.message : String(err)));
    return pollSignState(auth, attempt + 1);
  });
}

// ---------------- 每日分享任务（/bbs/app/feeds 等 web 接口 + data_report 上报） ----------------

var SHARE_TASK_NAMES = { "1": "分享帖子", "19": "分享游戏", "31": "分享评价" };
var HEYBOX_WEB_UA = "Mozilla/5.0 (Linux; Android 14; Android; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.192 Mobile Safari/537.36";

function randBytes(n) {
  var b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}
function bytesToHex(b) {
  var s = "";
  for (var i = 0; i < b.length; i++) s += ("0" + b[i].toString(16)).slice(-2);
  return s;
}
function uuidv4() {
  var a = randBytes(16);
  a[6] = (a[6] & 15) | 64;
  a[8] = (a[8] & 63) | 128;
  var h = bytesToHex(a);
  return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
}
function bytesToBase64(bytes) {
  var s = "";
  for (var i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
  }
  return btoa(s);
}
function base64ToBytes(s) {
  var clean = s.replace(/\s/g, "");
  while (clean.length % 4) clean += "=";
  var bin = atob(clean);
  var out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function androidBase64(bytes) {
  var s = bytesToBase64(bytes);
  return (s.match(/.{1,76}/g) || []).join("\n") + "\n";
}

// ---- MD5 ----
var MD5_SHIFT = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
var MD5_K = [];
(function () {
  for (var i = 0; i < 64; i++) MD5_K.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
})();
function md5Hex(text) {
  var input = new TextEncoder().encode(text), n = input.length;
  var total = ((n + 9 + 63) >> 6) << 6;
  var data = new Uint8Array(total);
  data.set(input);
  data[n] = 128;
  var bits = BigInt(n) * BigInt(8);
  for (var i = 0; i < 8; i++) data[total - 8 + i] = Number((bits >> BigInt(i * 8)) & BigInt(255));
  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (var off = 0; off < total; off += 64) {
    var a = a0, b = b0, c = c0, d = d0;
    var M = [];
    for (var j = 0; j < 16; j++) {
      M.push((data[off + j * 4] | (data[off + j * 4 + 1] << 8) | (data[off + j * 4 + 2] << 16) | (data[off + j * 4 + 3] << 24)) >>> 0);
    }
    for (var k = 0; k < 64; k++) {
      var F, g;
      if (k < 16) { F = (b & c) | (~b & d); g = k; }
      else if (k < 32) { F = (d & b) | (~d & c); g = (5 * k + 1) % 16; }
      else if (k < 48) { F = b ^ c ^ d; g = (3 * k + 5) % 16; }
      else { F = c ^ (b | ~d); g = (7 * k) % 16; }
      var x = (a + F + MD5_K[k] + M[g]) | 0;
      var sh = MD5_SHIFT[k];
      var rot = (x << sh) | (x >>> (32 - sh));
      a = d; d = c; c = b; b = (b + rot) | 0;
    }
    a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
  }
  return [a0, b0, c0, d0].map(function (x) {
    return [x & 255, (x >>> 8) & 255, (x >>> 16) & 255, (x >>> 24) & 255].map(function (v) {
      return ("0" + v.toString(16)).slice(-2);
    }).join("");
  }).join("");
}

// ---- CRC32（反射多项式）----
function crc32Ref(bytes, polynomial) {
  var crc = 0xffffffff;
  for (var i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (var bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? polynomial : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ---- 未压缩的 gzip 块（store）----
function gzipStore(bytes) {
  if (bytes.length > 65535) throw new Error("上报内容过长");
  var n = bytes.length;
  var out = new Uint8Array(10 + 5 + n + 8);
  out.set([31, 139, 8, 0, 0, 0, 0, 0, 0, 255], 0);
  out[10] = 1;
  out[11] = n & 255;
  out[12] = (n >>> 8) & 255;
  var inv = (~n) & 65535;
  out[13] = inv & 255;
  out[14] = inv >>> 8;
  out.set(bytes, 15);
  var crc = crc32Ref(bytes, 0xedb88320);
  var p = 15 + n;
  for (var i = 0; i < 4; i++) out[p + i] = (crc >>> (8 * i)) & 255;
  var size = n >>> 0;
  for (var j = 0; j < 4; j++) out[p + 4 + j] = (size >>> (8 * j)) & 255;
  return out;
}

// ---- AES-128-CBC（纯 JS）----
var AES_SBOX = (function () {
  function xtime(a) { return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff; }
  function mul(a, b) {
    var p = 0;
    for (var i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      a = xtime(a);
      b >>= 1;
    }
    return p;
  }
  function rotl(v, n) { return ((v << n) | (v >> (8 - n))) & 0xff; }
  function inv(a) {
    if (!a) return 0;
    var r = 1;
    for (var i = 0; i < 254; i++) r = mul(r, a);
    return r;
  }
  var sbox = [];
  for (var x = 0; x < 256; x++) {
    var s = inv(x);
    sbox.push((s ^ rotl(s, 1) ^ rotl(s, 2) ^ rotl(s, 3) ^ rotl(s, 4) ^ 0x63) & 0xff);
  }
  return sbox;
})();
var AES_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

function aesExpandKey(key) {
  var w = new Uint8Array(176);
  w.set(key, 0);
  for (var i = 16; i < 176; i += 4) {
    var t0 = w[i - 4], t1 = w[i - 3], t2 = w[i - 2], t3 = w[i - 1];
    if (i % 16 === 0) {
      var tmp = t0;
      t0 = AES_SBOX[t1] ^ AES_RCON[i / 16 - 1];
      t1 = AES_SBOX[t2];
      t2 = AES_SBOX[t3];
      t3 = AES_SBOX[tmp];
    }
    w[i] = w[i - 16] ^ t0;
    w[i + 1] = w[i - 15] ^ t1;
    w[i + 2] = w[i - 14] ^ t2;
    w[i + 3] = w[i - 13] ^ t3;
  }
  return w;
}
function gfMul(a, b) {
  var p = 0;
  for (var i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    var hi = a & 0x80;
    a = (a << 1) & 0xff;
    if (hi) a ^= 0x1b;
    b >>= 1;
  }
  return p;
}
function aesEncryptBlock(input, rk) {
  var s = new Uint8Array(16);
  s.set(input);
  for (var i = 0; i < 16; i++) s[i] ^= rk[i];
  for (var round = 1; round <= 10; round++) {
    for (var j = 0; j < 16; j++) s[j] = AES_SBOX[s[j]];
    var t;
    t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
    t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
    t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;
    if (round !== 10) {
      for (var c = 0; c < 4; c++) {
        var i0 = 4 * c;
        var a0 = s[i0], a1 = s[i0 + 1], a2 = s[i0 + 2], a3 = s[i0 + 3];
        s[i0] = gfMul(a0, 2) ^ gfMul(a1, 3) ^ a2 ^ a3;
        s[i0 + 1] = a0 ^ gfMul(a1, 2) ^ gfMul(a2, 3) ^ a3;
        s[i0 + 2] = a0 ^ a1 ^ gfMul(a2, 2) ^ gfMul(a3, 3);
        s[i0 + 3] = gfMul(a0, 3) ^ a1 ^ a2 ^ gfMul(a3, 2);
      }
    }
    for (var k = 0; k < 16; k++) s[k] ^= rk[round * 16 + k];
  }
  return s;
}
function aesCbcEncrypt(keyBytes, ivBytes, data) {
  var rk = aesExpandKey(keyBytes);
  var pad = 16 - (data.length % 16);
  var total = data.length + pad;
  var out = new Uint8Array(total);
  var prev = new Uint8Array(ivBytes);
  var block = new Uint8Array(16);
  for (var off = 0; off < total; off += 16) {
    for (var j = 0; j < 16; j++) {
      var v = (off + j < data.length) ? data[off + j] : pad;
      block[j] = v ^ prev[j];
    }
    var enc = aesEncryptBlock(block, rk);
    out.set(enc, off);
    prev = enc;
  }
  return out;
}

// ---- RSA PKCS#1 v1.5 ----
var RSA_N_B64URL = "2YI1cAIik42eeZxvpluq900lOBArzWKgzCEv24Qo9kGh-RiPymW9kwafggb1I_UixZ5iUNJMx8x6BmQkPPFXrwn3xeyXjxhfXJikKqLZX0ym1eKMVeYi8-yUhum_1YOwF7a06JTbVrGvB4gdLSNGApWGkJTl5uFMS3ksUMEhRE8";
function bytesToBigInt(b) {
  var x = BigInt(0);
  for (var i = 0; i < b.length; i++) x = (x << BigInt(8)) | BigInt(b[i]);
  return x;
}
function bigIntToBytes(x, n) {
  var a = new Uint8Array(n);
  for (var i = n - 1; i >= 0; i--) {
    a[i] = Number(x & BigInt(255));
    x >>= BigInt(8);
  }
  return a;
}
function modPow(b, e, m) {
  var r = BigInt(1);
  b = b % m;
  while (e > BigInt(0)) {
    if (e & BigInt(1)) r = (r * b) % m;
    b = (b * b) % m;
    e >>= BigInt(1);
  }
  return r;
}
function rsaPkcs1Encrypt(message) {
  var modulusBytes = base64ToBytes(RSA_N_B64URL.replace(/-/g, "+").replace(/_/g, "/"));
  var k = modulusBytes.length;
  var ps = new Uint8Array(k - message.length - 3);
  var i = 0;
  while (i < ps.length) {
    var z = randBytes(Math.min(64, ps.length - i));
    for (var j = 0; j < z.length && i < ps.length; j++) if (z[j]) ps[i++] = z[j];
  }
  var em = new Uint8Array(k);
  em[0] = 0;
  em[1] = 2;
  em.set(ps, 2);
  em[2 + ps.length] = 0;
  em.set(message, 3 + ps.length);
  var m = bytesToBigInt(modulusBytes);
  var c = modPow(bytesToBigInt(em), BigInt(65537), m);
  return bigIntToBytes(c, k);
}

function encryptReport(events, time) {
  var keyBytes = randBytes(8);
  var aesKey = bytesToHex(keyBytes); // 16 ascii chars
  var payload = gzipStore(new TextEncoder().encode(JSON.stringify({ events: events })));
  var encrypted = aesCbcEncrypt(new TextEncoder().encode(aesKey), new TextEncoder().encode("abcdefghijklmnop"), payload);
  var data = androidBase64(encrypted);
  var key = androidBase64(rsaPkcs1Encrypt(new TextEncoder().encode(aesKey)));
  return { data: data, key: key, sid: md5Hex(key + time) + md5Hex(data), time: time };
}

function shareEvent(action, content, sessionId, time) {
  var addition = {};
  for (var k in content) addition[k] = content[k];
  if (action !== "show") addition.plat = "WechatSession";
  addition.h_session_id = sessionId;
  return {
    type: action === "tap" ? "4" : "3",
    path: "/share/behavior/" + action,
    time: String(time),
    addition: addition
  };
}

// ---- Web 签名 ----
var WEB_ALPHA = "AB45STUVWZEFGJ6CH01D237IXYPQRKLMN89";
function normalizeSlashPath(path) {
  return "/" + String(path).split("/").filter(function (x) { return !!x; }).join("/") + "/";
}
function mapChars(text, chars) {
  var out = "";
  for (var i = 0; i < text.length; i++) out += chars[text.charCodeAt(i) % chars.length];
  return out;
}
function webSignature(path, time, nonce) {
  var parts = [
    mapChars(String(time + 1), WEB_ALPHA.slice(0, -2)),
    mapChars(normalizeSlashPath(path), WEB_ALPHA),
    mapChars(nonce, WEB_ALPHA)
  ];
  var mixed = "";
  var maxLen = Math.max(parts[0].length, parts[1].length, parts[2].length);
  for (var i = 0; i < maxLen; i++) {
    for (var p = 0; p < 3; p++) if (i < parts[p].length) mixed += parts[p][i];
  }
  var digest = md5Hex(mixed.slice(0, 20));
  var input = [];
  for (var j = 0; j < 6; j++) input.push(digest.charCodeAt(digest.length - 6 + j));
  function dbl(n) { return (n & 128) ? (((n << 1) ^ 27) & 255) : (n << 1); }
  function triple(n) { return dbl(n) ^ n; }
  function kk(n) { return triple(dbl(n)); }
  function cc(n) { return kk(triple(dbl(n))); }
  function ss(n) { return cc(n) ^ kk(n) ^ triple(n); }
  var transforms = [ss, cc, kk, triple];
  var tail = 0;
  for (var a = 4; a < 6; a++) tail += input[a];
  var total = tail;
  for (var row = 0; row < 4; row++) {
    for (var col = 0; col < 4; col++) total += input[col] ^ transforms[(col - row + 4) % 4](input[col]);
  }
  var suffix = String(total % 100);
  if (suffix.length < 2) suffix = "0" + suffix;
  return {
    hkey: mapChars(digest.slice(0, 5), WEB_ALPHA.slice(0, -4)) + suffix,
    _time: String(time),
    nonce: nonce
  };
}

function queryString(q) {
  var parts = [];
  for (var k in q) {
    if (q[k] === undefined || q[k] === null) continue;
    parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(q[k])));
  }
  return parts.join("&");
}

function httpPost(url, body, headers) {
  return new Promise(function (resolve, reject) {
    if (typeof $httpClient !== "undefined" && $httpClient) {
      $httpClient.post({ url: url, headers: headers, body: body }, function (err, res, data) {
        if (err) reject(new Error(String(err)));
        else resolve({ status: (res && res.status) || 200, body: data || "" });
      });
    } else {
      reject(new Error("当前环境不支持网络请求"));
    }
  });
}

function webHeaders(auth, hasBody) {
  var h = {
    "User-Agent": HEYBOX_WEB_UA,
    "Accept": "application/json, text/plain, */*",
    "Origin": "https://web.xiaoheihe.cn",
    "Referer": "https://web.xiaoheihe.cn/",
    "X-Requested-With": "com.max.xiaoheihe",
    "Cookie": "pkey=" + auth.pkey + "; x_xhh_tokenid=" + auth.tokenid + "; x_pkey=" + auth.pkey + "; x_heybox_id=" + auth.heybox_id
  };
  if (hasBody) h["Content-Type"] = "application/x-www-form-urlencoded;charset=UTF-8";
  return h;
}

function webRequest(auth, path, extra, host, body) {
  var time = Math.floor(Date.now() / 1000);
  var nonce = bytesToHex(randBytes(16)).toUpperCase();
  var sig = webSignature(path, time, nonce);
  var q = {
    app: "heybox",
    os_type: "web",
    x_app: "heybox",
    x_client_type: "web",
    x_os_type: "Android",
    x_client_version: HEYBOX_APP_VERSION,
    version: HEYBOX_APP_VERSION,
    heybox_id: auth.heybox_id
  };
  if (extra) for (var k in extra) if (extra[k] !== undefined && extra[k] !== null) q[k] = extra[k];
  q.hkey = sig.hkey;
  q._time = sig._time;
  q.nonce = sig.nonce;
  var url = "https://" + host + path + "?" + queryString(q);
  var headers = webHeaders(auth, body !== undefined);
  var p = body !== undefined ? httpPost(url, body, headers) : httpGet(url, headers);
  return p.then(function (res) {
    var data = null;
    try { data = JSON.parse(res.body); } catch (e) { data = null; }
    if (!data || data.status !== "ok") {
      throw new Error("接口失败 " + path + " (" + ((data && data.status) || res.status) + ")");
    }
    return data.result;
  });
}

function reportEvent(auth, event) {
  var time = String(Math.floor(Date.now() / 1000));
  var enc = encryptReport([event], time);
  var sessionId = (event && event.addition && event.addition.h_session_id) || uuidv4();
  var path = "/account/data_report/";
  var sig = heyboxSign(path, time, auth.device_id + auth.heybox_id, HEYBOX_OS_VERSION, HEYBOX_APP_VERSION, "14");
  var params = buildParams(auth, path, sig);
  params.type = "104";
  params.time_ = time;
  params.session_id = sessionId;
  var url = "https://data.xiaoheihe.cn" + path + "?" + heyboxQuery(params);
  var headers = buildHeaders(auth);
  headers["Content-Type"] = "application/x-www-form-urlencoded";
  var body = "data=" + encodeURIComponent(enc.data) + "&key=" + encodeURIComponent(enc.key) + "&sid=" + encodeURIComponent(enc.sid);
  function once(attempt) {
    return httpPost(url, body, headers).then(function (res) {
      var d = null;
      try { d = JSON.parse(res.body); } catch (e) { d = null; }
      if (d && d.status === "ok") return d;
      throw new Error("上报失败 " + ((d && (d.msg || d.status)) || res.status));
    }, function (e) { throw e || new Error("上报网络错误"); }).catch(function (err) {
      if (attempt >= 2) throw err;
      return sleep(1500 + attempt * 1500).then(function () { return once(attempt + 1); });
    });
  }
  return once(0);
}

function findGames(node, out) {
  if (!out) out = [];
  if (!node || typeof node !== "object") return out;
  if (node.appid && node.h_src) {
    var id = String(node.appid);
    var dup = false;
    for (var i = 0; i < out.length; i++) if (out[i].app_id === id) dup = true;
    if (!dup) out.push({ app_id: id, h_src: String(node.h_src) });
  }
  for (var k in node) {
    var v = node[k];
    if (v && typeof v === "object") findGames(v, out);
  }
  return out;
}

async function nativeGet(auth, path, extra) {
  var now = String(Math.floor(Date.now() / 1000));
  var p = path.slice(-1) === "/" ? path : path + "/";
  var sig = heyboxSign(p, now, auth.device_id + auth.heybox_id, HEYBOX_OS_VERSION, HEYBOX_APP_VERSION, "14");
  var params = buildParams(auth, p, sig);
  if (extra) for (var k in extra) if (extra[k] !== undefined && extra[k] !== null) params[k] = extra[k];
  var res = await httpGet(HEYBOX_API + path + "?" + heyboxQuery(params), buildHeaders(auth));
  var data = null;
  try { data = JSON.parse(res.body); } catch (e) { data = null; }
  if (!data || data.status !== "ok") {
    throw new Error("接口失败 " + path + " (" + ((data && (data.msg || data.status)) || res.status) + ")");
  }
  return data.result;
}

async function nativeGetRetry(auth, path, extra, tries) {
  var n = tries || 4;
  var lastErr = null;
  for (var i = 0; i < n; i++) {
    try {
      return await nativeGet(auth, path, extra);
    } catch (e) {
      lastErr = e;
      if (i < n - 1) await sleep(1500 + i * 2000);
    }
  }
  throw lastErr || new Error("接口失败 " + path);
}

async function loadShareGames(auth) {
  var limits = ["20", "10", "30"];
  var lastErr = null;
  for (var i = 0; i < limits.length; i++) {
    try {
      var r = await nativeGetRetry(auth, "/game/all_recommend/v2", { offset: "0", limit: limits[i] }, 3);
      var games = findGames(r);
      if (games.length) return games;
      lastErr = new Error("推荐游戏列表为空");
    } catch (e) {
      lastErr = e;
    }
    await sleep(1500);
  }
  throw lastErr || new Error("未找到游戏条目");
}

async function selectShare(auth, id) {
  if (id === "1") {
    var f = null;
    var lastErr = null;
    for (var a = 0; a < 3; a++) {
      try {
        f = await nativeGetRetry(auth, "/bbs/app/feeds", { offset: "0", limit: "20", pull: "1", last_pull: "1" }, 3);
        break;
      } catch (e) { lastErr = e; await sleep(1500); }
    }
    if (!f) throw lastErr || new Error("拉取帖子流失败");
    var links = (f && f.links) || [];
    for (var i = 0; i < links.length; i++) {
      var p = links[i];
      var lid = p && (p.linkid || p.link_id);
      if (lid && p.h_src) return { src: "link", link_id: String(lid), h_src: p.h_src };
    }
    throw new Error("未找到可分享帖子");
  }
  var games = await loadShareGames(auth);
  if (id === "19") return { src: "game_detail", app_id: games[0].app_id, h_src: games[0].h_src };
  var lastErr2 = null;
  for (var g = 0; g < games.length && g < 5; g++) {
    try {
      var c = await nativeGetRetry(auth, "/bbs/app/link/game/comments", { appid: games[g].app_id, api_version: "4", offset: "0", limit: "20" }, 3);
      var cls = (c && c.links) || [];
      var target = null;
      for (var j = 0; j < cls.length; j++) {
        var r = cls[j];
        if (r && (r.linkid || r.link_id) && r.userid) { target = r; break; }
      }
      if (!target) continue;
      var d = await nativeGetRetry(auth, "/game/comment/share_data/", { appid: games[g].app_id, userid: String(target.userid) }, 3);
      if (d && d.comment_detail && d.comment_detail.linkid) {
        return { src: "game_comment", link_id: String(d.comment_detail.linkid) };
      }
    } catch (e) { lastErr2 = e; await sleep(1000); }
  }
  throw lastErr2 || new Error("未找到游戏评价");
}

async function shareCandidates(auth, id) {
  if (id === "1") {
    var f = null;
    var lastErr = null;
    for (var a = 0; a < 3; a++) {
      try {
        f = await nativeGetRetry(auth, "/bbs/app/feeds", { offset: "0", limit: "20", pull: "1", last_pull: "1" }, 3);
        break;
      } catch (e) { lastErr = e; await sleep(1500); }
    }
    if (!f) throw lastErr || new Error("拉取帖子流失败");
    var links = (f && f.links) || [];
    var out = [];
    for (var i = 0; i < links.length && out.length < 4; i++) {
      var p = links[i];
      var lid = p && (p.linkid || p.link_id);
      if (lid && p.h_src) out.push({ src: "link", link_id: String(lid), h_src: p.h_src });
    }
    if (!out.length) throw new Error("未找到可分享帖子");
    return out;
  }
  var games = await loadShareGames(auth);
  if (id === "19") {
    var out2 = [];
    for (var g = 0; g < games.length && g < 5; g++) {
      out2.push({ src: "game_detail", app_id: games[g].app_id, h_src: games[g].h_src });
    }
    if (!out2.length) throw new Error("未找到游戏条目");
    return out2;
  }
  var out3 = [];
  var lastErr2 = null;
  for (var k = 0; k < games.length && k < 6 && out3.length < 3; k++) {
    try {
      var c = await nativeGetRetry(auth, "/bbs/app/link/game/comments", { appid: games[k].app_id, api_version: "4", offset: "0", limit: "20" }, 3);
      var cls = (c && c.links) || [];
      var target = null;
      for (var j = 0; j < cls.length; j++) {
        var r = cls[j];
        if (r && (r.linkid || r.link_id) && r.userid) { target = r; break; }
      }
      if (!target) continue;
      var d = await nativeGetRetry(auth, "/game/comment/share_data/", { appid: games[k].app_id, userid: String(target.userid) }, 3);
      if (d && d.comment_detail && d.comment_detail.linkid) {
        out3.push({ src: "game_comment", link_id: String(d.comment_detail.linkid) });
      }
    } catch (e) { lastErr2 = e; await sleep(1000); }
  }
  if (!out3.length) throw lastErr2 || new Error("未找到游戏评价");
  return out3;
}

// 任务奖励清单里的图标 → 类型（经验 / H币 / 电池）
var AWARD_ICONS = {
  "b9aca51c41694ca32f36f4a16d980c40": "exp",
  "c10d89ae4e547bee22c53412eb7b9946": "coin",
  "e63b192a7acf06a5c6286a830593ee07": "battery"
};

function parseTaskAwards(awardDesc) {
  var o = { exp: 0, coin: 0, battery: 0 };
  if (!awardDesc || !awardDesc.length) return o;
  for (var i = 0; i < awardDesc.length; i++) {
    var a = awardDesc[i] || {};
    var m = /(\d+)/.exec(String(a.desc || ""));
    if (!m) continue;
    var icon = String(a.icon || "");
    var kind = null;
    for (var digest in AWARD_ICONS) {
      if (icon.indexOf(digest) >= 0) { kind = AWARD_ICONS[digest]; break; }
    }
    if (kind) o[kind] += Number(m[1]);
  }
  return o;
}

// 每日任务：签到（type=sign）+ 三个分享任务（task_id 1/19/31）的状态与奖励
function parseDailyTaskInfo(d) {
  var list = (d && d.result && d.result.task_list) || [];
  var daily = null;
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].title === "每日任务") daily = list[i];
  var states = {};
  var awards = {};
  if (daily && daily.tasks) {
    for (var j = 0; j < daily.tasks.length; j++) {
      var t = daily.tasks[j] || {};
      var id = (t.report_extra && t.report_extra.task_id) ? String(t.report_extra.task_id) : "";
      var key = id;
      if (!key && (t.type === "sign" || t.title === "签到")) key = "sign";
      if (key === "sign" || key === "1" || key === "19" || key === "31") {
        states[key] = t.state;
        awards[key] = parseTaskAwards(t.award_desc_v2);
      }
    }
  }
  return { states: states, awards: awards };
}

function parseShareTaskStates(d) {
  var info = parseDailyTaskInfo(d);
  var states = {};
  var ids = ["1", "19", "31"];
  for (var i = 0; i < ids.length; i++) if (info.states[ids[i]]) states[ids[i]] = info.states[ids[i]];
  return states;
}

async function fetchShareTaskStates(auth) {
  var lastErr = null;
  for (var i = 0; i < 4; i++) {
    try {
      var now = String(Math.floor(Date.now() / 1000));
      var path = "/task/list_v2/";
      var sig = heyboxSign(path, now, auth.device_id + auth.heybox_id, HEYBOX_OS_VERSION, HEYBOX_APP_VERSION, "14");
      var res = await signedGet(auth, "/task/list_v2", sig);
      if (res.data && res.data.status === "ok") return parseShareTaskStates(res.data);
      lastErr = new Error("任务列表获取失败 (" + ((res.data && (res.data.msg || res.data.status)) || res.status) + ")");
    } catch (e) { lastErr = e; }
    if (i < 3) await sleep(1500 + i * 1500);
  }
  throw lastErr || new Error("任务列表获取失败");
}

async function fetchTaskSnapshot(auth) {
  for (var i = 0; i < 4; i++) {
    try {
      var now = String(Math.floor(Date.now() / 1000));
      var path = "/task/list_v2/";
      var sig = heyboxSign(path, now, auth.device_id + auth.heybox_id, HEYBOX_OS_VERSION, HEYBOX_APP_VERSION, "14");
      var res = await signedGet(auth, "/task/list_v2", sig);
      if (res.data && res.data.status === "ok") {
        var u = (res.data.result && res.data.result.user) || {};
        var li = u.level_info || {};
        var info = parseDailyTaskInfo(res.data);
        return {
          states: info.states,
          awards: info.awards,
          coin: Number(li.coin),
          exp: Number(li.exp),
          battery: Number(u.battery)
        };
      }
    } catch (e) {}
    if (i < 3) await sleep(1500 + i * 1500);
  }
  return null;
}

async function runShareTasks(auth, onlyIds) {
  var ids = (onlyIds && onlyIds.length) ? onlyIds : ["1", "19", "31"];
  var states = await fetchShareTaskStates(auth);
  var results = [];
  for (var idx = 0; idx < ids.length; idx++) {
    var id = ids[idx];
    var name = SHARE_TASK_NAMES[id];
    if (states[id] === "finish") { results.push(name + "已完成"); continue; }
    var cands = [];
    try {
      cands = await shareCandidates(auth, id);
    } catch (e) {
      console.log("share task " + id + " candidates error: " + (e && e.message ? e.message : String(e)));
      results.push(name + "失败");
      continue;
    }
    var done = false;
    var lastErr = null;
    for (var ci = 0; ci < cands.length && !done; ci++) {
      try {
        var content = cands[ci];
        var sessionId = uuidv4();
        var actions = ["show", "tap", "success"];
        for (var a = 0; a < actions.length; a++) {
          var tm = Math.floor(Date.now() / 1000);
          await reportEvent(auth, shareEvent(actions[a], content, sessionId, tm));
          if (actions[a] === "tap") await sleep(2000);
        }
        var delays = [2000, 3000, 5000, 8000];
        for (var di = 0; di < delays.length; di++) {
          await sleep(delays[di]);
          states = await fetchShareTaskStates(auth);
          if (states[id] === "finish") { done = true; break; }
        }
      } catch (e) {
        lastErr = e;
        console.log("share task " + id + " candidate " + ci + " error: " + (e && e.message ? e.message : String(e)));
        await sleep(1500);
      }
    }
    results.push(name + (done ? "完成" : "失败"));
    if (!done && lastErr) console.log("share task " + id + " last error: " + (lastErr && lastErr.message ? lastErr.message : String(lastErr)));
    if (idx < ids.length - 1) await sleep(10000);
  }
  return results;
}

var DAILY_SUMMARY_KEY = "heybox_daily_summary_v1";
var HB_IS_FINAL = false;

function pad2(n) { return (n < 10 ? "0" : "") + n; }
function cstDateKey() {
  var d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
}
function loadDailySummary() {
  try {
    var raw = $persistentStore.read(DAILY_SUMMARY_KEY);
    var o = raw ? JSON.parse(raw) : null;
    if (!o || o.date !== cstDateKey() || !o.items) return { date: cstDateKey(), items: {} };
    return o;
  } catch (e) {
    return { date: cstDateKey(), items: {} };
  }
}
function saveDailySummary(o) {
  try { $persistentStore.write(JSON.stringify(o), DAILY_SUMMARY_KEY); } catch (e) {}
}
function clearDailySummary() {
  try { $persistentStore.write("", DAILY_SUMMARY_KEY); } catch (e) {}
}
function recordDailyItem(key, value) {
  var o = loadDailySummary();
  o.items[key] = value;
  saveDailySummary(o);
}
function buildDailySummary() {
  var o = loadDailySummary();
  var order = [["sign", "签到"], ["post", "分享帖子"], ["game", "分享游戏"], ["review", "分享评价"]];
  var parts = [];
  for (var i = 0; i < order.length; i++) {
    var v = o.items[order[i][0]];
    parts.push(v ? String(v) : order[i][1] + "：未运行");
  }
  return parts.join("；");
}
function parseHeyboxArgs() {
  var out = {};
  try {
    if (typeof $argument !== "undefined" && $argument) {
      if (typeof $argument === "object") {
        for (var k in $argument) out[k] = $argument[k];
      } else {
        var s = String($argument).trim();
        s.split(/[&,]/).forEach(function (kv) {
          var i = kv.indexOf("=");
          if (i < 0) return;
          var key = kv.slice(0, i).trim();
          var val = kv.slice(i + 1).trim();
          try { val = decodeURIComponent(val); } catch (e) {}
          if (key) out[key] = val;
        });
      }
    }
  } catch (e) {}
  return out;
}
function sendDailySummary() {
  var summary = buildDailySummary();
  clearDailySummary();
  notifyAndDone("小黑盒每日任务", summary);
}
function finishDailyItem(key, text) {
  recordDailyItem(key, text);
  console.log("[小黑盒] " + key + " -> " + text);
  if (HB_IS_FINAL) sendDailySummary();
  else $done({});
}

function doSign(auth) {
  function attempt(n) {
    return signOnce(auth).then(function (res) {
      var d = res.data || {};
      if (d.status === "relogin" || d.status === "lack_token") {
        throw new Error("登录态已失效，请重新打开小黑盒 App 登录");
      }
      if (d.status !== "ok") {
        var em = (d.msg || "签到请求失败") + (d.status ? " (" + d.status + ")" : "");
        if (n < 2 && /rnd|failed|mismatch/i.test(String(d.status) + " " + String(d.msg || ""))) {
          return sleep(1500).then(function () { return attempt(n + 1); });
        }
        throw new Error(em);
      }
      var st = d.result && d.result.state;
      if (st === "ignore") return { message: "今日已签到" };
      if (st === "ok") {
        var pd0 = (d.result && d.result.popup && d.result.popup.data) || {};
        var m0 = d.msg || "签到成功";
        var e0 = Number(pd0.sign_in_exp || 0);
        if (e0 > 0 && m0.indexOf("经验") < 0) m0 += "、" + e0 + "经验";
        return { message: m0, coin: Number(pd0.sign_in_coin || 0), exp: e0 };
      }
      return pollSignState(auth, 0).then(function (r) {
        var m = r.message || "签到成功";
        if (r.exp > 0 && m.indexOf("经验") < 0) m += "、" + r.exp + "经验";
        return { message: m, coin: r.coin || 0, exp: r.exp || 0 };
      });
    }, function (err) {
      // 网络层失败（Request timeout 等）：重试
      if (n < 2) {
        console.log("[小黑盒] sign 请求网络错误，重试: " + (err && err.message ? err.message : String(err)));
        return sleep(1500).then(function () { return attempt(n + 1); });
      }
      throw err;
    });
  }
  return attempt(0);
}

function heyboxMain() {
  var args = parseHeyboxArgs();
  var mode = String(args.mode || "all").toLowerCase();
  HB_IS_FINAL = args.final === true || /^(1|true|yes)$/i.test(String(args.final || ""));
  console.log("[小黑盒] mode=" + mode + " final=" + HB_IS_FINAL);

  if (mode === "summary") { sendDailySummary(); return; }

  var raw = null;
  try { raw = $persistentStore.read(HEYBOX_STORE_KEY); } catch (e) { raw = null; }
  var auth = null;
  try { auth = raw ? JSON.parse(raw) : null; } catch (e) { auth = null; }
  var authOk = !!(auth && auth.pkey && auth.tokenid && auth.heybox_id && auth.device_id);
  var itemKey = mode === "sign" ? "sign" : mode === "post" ? "post" : mode === "game" ? "game" : mode === "review" ? "review" : "";
  if (!authOk) {
    var msg = !raw ? "未找到登录态：请打开一次小黑盒 App" : "登录态不完整：请打开一次小黑盒 App 重新捕获";
    if (itemKey) finishDailyItem(itemKey, "失败（" + msg + "）");
    else notifyAndDone("小黑盒签到", msg);
    return;
  }

  if (mode === "sign") {
    doSign(auth).then(function (r) { finishDailyItem("sign", r.message); },
      function (e) { finishDailyItem("sign", "签到失败：" + (e && e.message ? e.message : String(e))); });
    return;
  }
  var idByMode = { post: "1", game: "19", review: "31" };
  if (idByMode[mode]) {
    runShareTasks(auth, [idByMode[mode]]).then(function (res) {
      finishDailyItem(mode, res && res[0] ? res[0] : "失败");
    }, function (e) {
      finishDailyItem(mode, "失败：" + (e && e.message ? e.message : String(e)));
    });
    return;
  }

  // 默认 all：签到 + 三个分享任务（间隔 10 秒），一条紧凑两行通知
  var startSnap = null;
  // 本次新完成的任务奖励（按任务奖励清单加总，含连续签到翻倍后的数值）
  function sumNewAwards(s0, s1) {
    if (!s0 || !s1 || !s0.states || !s1.states || !s1.awards) return null;
    var keys = ["sign", "1", "19", "31"];
    var out = { exp: 0, coin: 0, battery: 0 };
    var any = false;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (s0.states[k] !== "finish" && s1.states[k] === "finish") {
        var a = s1.awards[k];
        if (a) { out.exp += a.exp; out.coin += a.coin; out.battery += a.battery; any = true; }
      }
    }
    return any ? out : null;
  }

  function compactNotify(shareResults, s0, s1) {
    var signDone = !!(s1 && s1.states && s1.states.sign === "finish");
    var marks = ["签到" + (signDone ? "✓" : "✗")];
    var names = ["帖子", "游戏", "评价"];
    var sr = shareResults || [];
    for (var i = 0; i < 3; i++) {
      var v = sr[i] ? String(sr[i]) : "";
      marks.push(names[i] + (v.indexOf("完成") >= 0 ? "✓" : "✗"));
    }
    var line2 = "共计 未统计";
    var aw = sumNewAwards(s0, s1);
    if (aw) {
      line2 = "共计 +" + aw.exp + "经验 +" + aw.coin + "H币 +" + aw.battery + "电池";
    } else if (s0 && s1 && isFinite(s0.coin) && isFinite(s1.coin) && isFinite(s0.exp) && isFinite(s1.exp)) {
      var de = Math.max(0, Math.round(s1.exp - s0.exp));
      var dc = Math.max(0, Math.round(s1.coin - s0.coin));
      var db = Math.max(0, Math.round((Number(s1.battery) || 0) - (Number(s0.battery) || 0)));
      if (de || dc || db) line2 = "共计 +" + de + "经验 +" + dc + "H币 +" + db + "电池";
      else line2 = "本次无新增（任务今日已完成过）";
    }
    return marks.join(" ") + "\n" + line2;
  }
  var signError = null;
  fetchTaskSnapshot(auth).then(function (s0) { startSnap = s0; }, function () { startSnap = null; }).then(function () {
    return doSign(auth).then(function (r) { return r; }, function (e) {
      signError = (e && e.message) ? e.message : String(e);
      console.log("[小黑盒] 签到失败，继续分享任务: " + signError);
      return { message: "签到失败：" + signError };
    });
  }).then(function (r) {
    return sleep(10000).then(function () {
      return runShareTasks(auth).then(function (shareResults) {
        return { shareResults: shareResults || [] };
      }, function (e) {
        return { shareResults: [] };
      });
    });
  }).then(function (r) {
    return fetchTaskSnapshot(auth).then(function (s1) {
      return { text: compactNotify(r.shareResults, startSnap, s1) };
    }, function () {
      return { text: compactNotify(r.shareResults, startSnap, null) };
    });
  }).then(function (r) {
    var out = r.text;
    if (signError) out += "\n签到失败：" + signError;
    notifyAndDone("小黑盒每日任务", out);
  }).catch(function (err) {
    notifyAndDone("小黑盒每日任务失败", (err && err.message) ? err.message : String(err));
  });
}

// 供 Node 本地测试使用
if (typeof globalThis !== "undefined") {
  globalThis.__heyboxTest = { heyboxSign: heyboxSign, sha512Core: sha512Core };
}

heyboxMain();
