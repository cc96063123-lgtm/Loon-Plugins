/**
 * ⛽ 全国实时油价查询（Loon 版 v2 · 插件适配）
 * ------------------------------------------------------------------
 * 数据源：http://m.qiyoujiage.com/
 * 原始脚本：Egern Oil_Widget（IBL3ND/module）
 * Loon 适配：mosen
 * 二次修改：cc96063123-lgtm（通知附油价图片、去掉彩色圆点符号；托管于 Loon-Plugins 仓库）
 #!author=mosen[https://github.com/mosenwoek],moyan[https://t.me/tgxiaoxizf_bot]
 *
 * ⚠️ Loon 没有「脚本小组件」运行时（Egern 的 ctx.widget / WidgetKit
 *    是 Egern 独有），所以本脚本用【通知】展示油价。
 *    想要真桌面小组件 → Scriptable / Widgy。
 *
 * ─────────────────────────────────────────────────────────────
 * 用法（插件版）
 * ─────────────────────────────────────────────────────────────
 * 装上 oil.lpx 后，插件设置里有：
 *   · 地区          中文（"北京" / "广东-深圳"）或拼音（beijing / guangdong/shenzhen）
 *   · 显示调价趋势  switch
 *   · 推送通知      switch
 *   · 定时          Cron 表达式（默认 0 8,20 * * *）
 *
 * 参数三级优先：插件 [Argument] > persistentStore oil_region > 默认 beijing
 *
 * ─────────────────────────────────────────────────────────────
 * 存储
 * ─────────────────────────────────────────────────────────────
 *   oil_cache       最近一次油价 JSON（断网时回退用）
 *   oil_region      手动填的地区（BoxJS / 旧配置兼容）
 *   oil_debug       "true" 打开调试日志
 */

const SCRIPT_VERSION = "2.1.0";
const NAME = "油价查询";
const K_REGION = "oil_region";
const K_CACHE = "oil_cache";
const K_DEBUG = "oil_debug";
const BASE_URL = "http://m.qiyoujiage.com";
const NOTIFY_IMG = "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";

const isQuanX = typeof $task !== "undefined";
const isLoon = typeof $loon !== "undefined";
const TIMEOUT = (isLoon || isQuanX) ? 15000 : 15;

/* 插件 [Argument]（对象）或字符串参数 */
const PLUGIN = (typeof $argument !== "undefined" && $argument && typeof $argument === "object") ? $argument : {};
if (typeof $argument === "string" && $argument.trim()) {
    // 字符串参数 key=value&key=value 解析（支持中文值）
    $argument.split("&").forEach(kv => {
        const i = kv.indexOf("=");
        if (i > 0) {
            const k = kv.slice(0, i).trim();
            let v = kv.slice(i + 1).trim();
            try { v = decodeURIComponent(v); } catch (_) {}
            if (k) PLUGIN[k] = v;
        } else {
            // 整串就是一个地区名（如直接填"贵州-黔东南"）
            PLUGIN.region = kv.trim();
        }
    });
}

/* 中文 → 拼音映射 */
const REGION_MAP = {
    "北京": "beijing", "上海": "shanghai", "天津": "tianjin", "重庆": "chongqing",
    "广东-深圳": "guangdong/shenzhen", "广东-广州": "guangdong/guangzhou",
    "广东-珠海": "guangdong/zhuhai", "广东-佛山": "guangdong/foshan",
    "广东-东莞": "guangdong/dongguan", "广东-中山": "guangdong/zhongshan",
    "广东-惠州": "guangdong/huizhou", "广东-汕头": "guangdong/shantou",
    "江苏": "jiangsu/nanjing", "浙江": "zhejiang/hangzhou", "山东": "shandong/jinan",
    "河南": "henan/zhengzhou", "河北": "hebei/shijiazhuang", "四川": "sichuan/chengdu",
    "湖北": "hubei/wuhan", "湖南": "hunan/changsha", "安徽": "anhui/hefei",
    "福建": "fujian/fuzhou", "江西": "jiangxi/nanchang", "辽宁": "liaoning/shenyang",
    "陕西": "shanxi-3/xian", "海南": "hainan/haikou", "山西": "shanxi-1/taiyuan",
    "吉林": "jilin/changchun", "黑龙江": "heilongjiang/haerbin", "云南": "yunnan/kunming",
    "贵州": "guizhou/guiyang", "贵州-黔东南": "guizhou/qiandongnan",
    "贵州-黔南": "guizhou/qiannan", "贵州-黔西南": "guizhou/qianxinan",
    "贵州-遵义": "guizhou/zunyi", "贵州-安顺": "guizhou/anshun",
    "贵州-毕节": "guizhou/bijie", "贵州-六盘水": "guizhou/liupanshui", "广西": "guangxi/nanning", "甘肃": "gansu/lanzhou",
    "青海": "qinghai/xining", "宁夏": "ningxia/yinchuan", "新疆": "xinjiang/wulumuqi",
    "西藏": "xizang/lasa", "内蒙古": "neimenggu/huhehaote",
};

/* ────────────────── 存储适配 ────────────────── */
function readKey(k) {
    const v = isQuanX ? $prefs.valueForKey(k) : $persistentStore.read(k);
    return v === undefined || v === null ? "" : String(v);
}
function writeKey(v, k) {
    if (v === undefined || v === null) {
        if (isQuanX) return $prefs.removeValueForKey(k);
        return $persistentStore.write(null, k);
    }
    return isQuanX ? $prefs.setValueForKey(String(v), k) : $persistentStore.write(String(v), k);
}
function debugOn() {
    if (typeof PLUGIN.debug === "boolean") return PLUGIN.debug;
    if (typeof PLUGIN.debug === "string") return /^(true|1)$/i.test(PLUGIN.debug);
    return readKey(K_DEBUG) === "true";
}
function dbg(m) { if (debugOn()) console.log("[DEBUG] " + m); }

/* ────────────────── 通知 ────────────────── */
function notify(subtitle, body) {
    if (typeof PLUGIN.notify === "boolean" && !PLUGIN.notify) return;
    if (typeof PLUGIN.notify === "string" && /^(false|0)$/i.test(PLUGIN.notify)) return;
    try {
        if (isQuanX) $notify(NAME, subtitle, body);
        else $notification.post(NAME, subtitle, body, { mediaUrl: NOTIFY_IMG });
    } catch (e) {
        console.log("notify failed: " + (e && e.message));
    }
}

/* ────────────────── HTTP ────────────────── */
function httpGet(url) {
    return new Promise((resolve, reject) => {
        const opts = {
            url,
            headers: { referer: BASE_URL + "/", "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
            timeout: TIMEOUT,
        };
        const cb = (err, resp, data) => {
            if (err) {
                const detail = typeof err === "string" ? err : ((err && (err.message || err.error)) || "unknown");
                dbg("httpGet err: " + detail);
                return reject(new Error("网络请求失败" + (debugOn() ? "（" + detail + "）" : "")));
            }
            const status = resp && (resp.status || resp.statusCode);
            let text = data;
            if (text && typeof text !== "string") {
                try { text = new TextDecoder("utf-8").decode(text); } catch (_) { text = String(text); }
            }
            resolve({ status, text });
        };
        if (isQuanX) {
            opts.method = "GET";
            $task.fetch(opts).then(r => cb(null, r, r.body), e => cb(e && (e.error || e) || e));
        } else {
            $httpClient.get(opts, cb);
        }
    });
}

/* ────────────────── 地区解析 ────────────────── */
function resolveRegion(input) {
    const i = String(input || "").trim();
    if (!i) return "";
    if (REGION_MAP[i]) return REGION_MAP[i];
    return i; // 拼音直传
}

/* ────────────────── HTML 解析 ────────────────── */
function parseOil(html) {
    const out = { p92: null, p95: null, p98: null, diesel: null, regionName: "", trendInfo: "" };

    const titleMatch = html.match(/<title>([^_]+)_/);
    if (titleMatch && titleMatch[1]) {
        out.regionName = titleMatch[1].trim().replace(/(油价|实时|今日|最新|查询|价格)/g, "").trim();
    }

    const regPrice = /<dl>[\s\S]+?<dt>(.*油)<\/dt>[\s\S]+?<dd>(.*)\(元\)<\/dd>/gm;
    const nameMap = { "92": "p92", "95": "p95", "98": "p98", "0 号": "diesel", "柴油": "diesel" };
    let m;
    while ((m = regPrice.exec(html)) !== null) {
        const name = m[1].trim();
        const val = parseFloat(m[2].trim());
        if (isNaN(val)) continue;
        const key = Object.keys(nameMap).find(k => name.includes(k));
        if (key) out[nameMap[key]] = val;
    }

    const regTrend = /<div class="tishi">[\s\S]*?<span>([^<]+)<\/span>[\s\S]*?<br\/>([\s\S]+?)<br\/>/;
    const tm = html.match(regTrend);
    if (tm) {
        const span = tm[1].replace(/<[^>]+>/g, "").trim();
        const body = tm[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        out.trendInfo = `${span} ${body}`.trim();
    }
    return out;
}

/* ────────────────── 主流程 ────────────────── */
async function main() {
    console.log(`[INFO] ${NAME} v${SCRIPT_VERSION}`);

    // 地区三级优先：插件 > oil_region 键 > beijing
    let region = resolveRegion(String((PLUGIN.region !== undefined && PLUGIN.region !== null) ? PLUGIN.region : "").trim());
    if (!region) region = resolveRegion(readKey(K_REGION));
    if (!region) region = "beijing";
    dbg("region = " + region);

    // 趋势开关
    let showTrend = true;
    if (typeof PLUGIN.show_trend === "boolean") showTrend = PLUGIN.show_trend;
    else if (typeof PLUGIN.show_trend === "string") showTrend = !/^(false|0)$/i.test(PLUGIN.show_trend);
    else if (readKey("oil_show_trend") === "false") showTrend = false;

    const url = BASE_URL + "/" + region + ".shtml";
    const cache = (() => { try { return JSON.parse(readKey(K_CACHE) || "null"); } catch (_) { return null; } })();

    let oil;
    let fromCache = false;
    try {
        const resp = await httpGet(url);
        if (resp.status !== 200) throw new Error(`HTTP ${resp.status}`);
        oil = parseOil(resp.text);
        if (oil.p92 === null && oil.p95 === null && oil.diesel === null) throw new Error("页面解析失败");
        writeKey(JSON.stringify({ ...oil, region, ts: Date.now() }), K_CACHE);
        dbg("抓取成功");
    } catch (e) {
        dbg("抓取失败: " + e.message);
        if (cache && (cache.p92 !== null || cache.p95 !== null)) {
            oil = cache;
            fromCache = true;
            dbg("使用缓存（" + new Date(cache.ts).toLocaleString() + "）");
        } else {
            notify("❌ 油价查询失败", e.message + "\n请检查地区拼写或稍后重试");
            return;
        }
    }

    // ── 组装：一行一个油品，数字右对齐 ──
    const pad = v => (v === null || v === undefined) ? "  --" : v.toFixed(2).padStart(5);
    const row = (dot, label, v) => (dot ? dot + " " : "") + label + "  " + pad(v) + " 元/升";
    const body = [
        row("", "92号", oil.p92),
        row("", "95号", oil.p95),
        row("", "98号", oil.p98),
        row("", "柴油", oil.diesel),
    ].join("\n");

    const regionLabel = oil.regionName || region;
    // 副标题：地区 + 趋势（一行塞下，避免正文超 4 行被截断）
    const trend = shortTrend(oil.trendInfo, showTrend);
    const subtitle = (fromCache ? "⚠️ " : "") + regionLabel + (trend ? " · " + trend : " 今日油价");

    // ── 日志：与通知同格式 + 趋势全文 + 数据源 ──
    console.log("[DATA] " + regionLabel + " · " + fmtNow() + (fromCache ? " （缓存）" : ""));
    console.log("[DATA] " + row("", "92号", oil.p92));
    console.log("[DATA] " + row("", "95号", oil.p95));
    console.log("[DATA] " + row("", "98号", oil.p98));
    console.log("[DATA] " + row("", "柴油", oil.diesel));
    if (oil.trendInfo) console.log("[DATA] 📈 " + oil.trendInfo);
    if (fromCache) console.log("[DATA] ⚠️ 本次数据来自缓存（网络异常）");
    console.log("[DATA] 🔗 " + url);

    notify(subtitle, body);
}

/** 现在时间 "10-18 20:15" */
function fmtNow() {
    const d = new Date();
    const p = n => String(n).padStart(2, "0");
    return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

/** 趋势压成副标题一行，如 "10/15 搁浅" / "10/15 ↓0.15" */
function shortTrend(info, show) {
    if (!show || !info) return "";
    const t = String(info);
    // 日期 10月15日 -> 10/15
    let date = "";
    const dm = t.match(/(\d{1,2})月(\d{1,2})日/);
    if (dm) date = dm[1].replace(/^0/, "") + "/" + dm[2];
    // 方向
    let dir = "";
    if (/搁浅|不变|维持/.test(t)) dir = "搁浅";
    else if (/下调|下跌/.test(t)) dir = "↓";
    else if (/上调|上涨/.test(t)) dir = "↑";
    // 幅度
    let amt = "";
    const am = t.match(/(\d+(?:\.\d+)?)\s*[-~]\s*(\d+(?:\.\d+)?)\s*元\/升/);
    if (am) amt = am[1] + "-" + am[2];
    else {
        const am2 = t.match(/(\d+(?:\.\d+)?)\s*元\/升/);
        if (am2) amt = am2[1];
    }
    const parts = [date, dir + amt].filter(Boolean);
    return parts.join(" ");
}

main()
    .catch(e => notify("❌ " + NAME, (e && e.message) || String(e)))
    .then(() => $done());
