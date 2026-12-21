# Loon-Plugins

Loon 插件与分流规则合集。

## 快速入口（点这里进）

- 🧩 **插件**
  - [小黑盒每日签到 + 每日分享任务（xiaoheihe-sign.lpx）](插件/xiaoheihe-sign.lpx)
  - [heybox_cookie.js](插件/heybox_cookie.js) · [heybox_sign.js](插件/heybox_sign.js)
  - [油价查询（youjia.lpx）](插件/youjia.lpx)
  - [youjia.js](插件/youjia.js) · 插件图标 [youjiacx.png](插件/img/youjiacx.png)
  - [今日天气（tianqi.lpx）](插件/tianqi.lpx) · [tianqi.js](插件/tianqi.js)
  - [Loon 状态（loon-status.lpx）](插件/loon-status.lpx) · [loon_status.js](插件/loon_status.js)
  - [快手去广告（kuaishou.lpx）](插件/kuaishou.lpx) · [kuaishou_ads.js](插件/kuaishou_ads.js)
  - [快手去广告(轻量)（kuaishou-lite.lpx）](插件/kuaishou-lite.lpx)
- 📋 **规则**
  - [直连规则.list](规则/直连规则.list)
  - [追剧分流.list](规则/追剧分流.list)
  - [直连分流转换.list](规则/直连分流转换.list)

```
。
├── 插件/
│   ├── xiaoheihe-sign.lpx   # 小黑盒每日自动签到（插件入口）
│   ├── heybox_cookie.js     # 登录态捕获脚本
│   └── heybox_sign.js       # 每日 00:05 签到 + 每日分享任务脚本
└── 规则/
    ├── 直连分流转换.list
    ├── 直连规则.list
    └── 追剧分流.list
```

## 插件

### 快手去广告

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/kuaishou.lpx
```

- 移植自 son.zhiaon.top 的「快手去广告」（原作者 Servant9527，Surge 模块 2026-12-17 版）。
- 4 个广告接口直接回 `{}`；6 个接口改写响应：去掉开屏配置、精简侧栏入口、直播 banner、信息流广告、个人页推荐、私信推荐会话。
- 配合「广告平台拦截器」（BlockAdvertisers，拦截第三方广告联盟域名）效果更好。

### Loon 状态

给 Scripting 的「Loon 状态」桌面小组件提供数据（运行模式、出口节点、策略组数、WiFi），**不需要开启 MCP**。

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/loon-status.lpx
```

- 小组件请求 `http://1.1.1.1/loon-status/data` 时，由本插件拦截请求、直接返回 JSON（数据来自 Loon 脚本 API `$config.getConfig()`）。
- 不需要 MITM，也不访问外网。
- 开启 MCP 时，小组件还会额外显示流量、内存、请求数、已拦截；关闭 MCP 时只显示插件能提供的字段（模式 / 出口节点 / 策略组 / WiFi）。

### 今日天气

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/tianqi.lpx
```

- 数据源 `t.weather.sojson.com`，在插件设置里填「城市代码」（默认 静乐 101101012；北京 101010100、太原 101100101、上海 101020100，完整列表见脚本注释）。
- 定时默认 `0 7-19/4 * * *`（每天 7/11/15/19 点整），可在插件设置改；可关闭推送。
- 原脚本来自 yfamilys.com/plugin/tianqi.js，此副本仅做了 [Argument] 参数化适配。

### 油价查询

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/youjia.lpx
```

- 数据源 `qiyoujiage.com`，在插件设置里填「地区」（默认北京），默认每天 9:00 推一次通知。
- 通知正文四行：⛽️ 92号 / ⛽️ 95号 / ⛽️ 98号 / 🛢️ 柴油。
- 原版来自 [mosenwoek/proxy_app](https://github.com/mosenwoek/proxy_app)（原作者 Egern 群友 / mosen / moyan），此副本修改了图标前缀、地区映射（修复山西/西藏 404）并去掉附图。

### 小黑盒每日自动签到

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/xiaoheihe-sign.lpx
```

1. 安装后打开一次**小黑盒 App**（进入首页即可），插件会自动捕获登录 Cookie 并保存到 Loon 本地存储（`heybox_auth_v1`）。
2. 每天 **00:05** 自动签到，并自动完成「每日任务」里的三个分享任务（分享任意帖子 / 分享游戏详情 / 分享游戏评价）：向小黑盒上报分享埋点（`data.xiaoheihe.cn/account/data_report/`，AES-128-CBC + RSA 加密，本地生成签名），再回查任务列表确认。
3. 结果通过 Loon 通知提示（如「恭喜你签到成功，已获得 55H币；分享帖子已完成、分享游戏已完成、分享评价已完成」）。
4. 任意一步失败只影响对应任务，其余照常执行；Loon 需要保持后台运行且 VPN 开启（cron 由 Loon 触发）。

原理：小黑盒 App 接口需要 `hkey`（签名）与 `_rnd` 校验参数。脚本在本地按 Android 1.3.402 的签名协议计算（HMAC-SHA512 + 定制 SHA-512 + CRC32），请求时声明 `version=1.3.402`，并使用账号 Cookie（`pkey`、`x_xhh_tokenid`）与设备标识（`heybox_id`、`device_id`）。Cookie 只保存在本机 Loon 持久化存储中，不会上传到任何服务器。

## 规则

Loon → 规则 → 远程规则 里添加（或直接复制链接）：

| 规则 | 地址 |
| --- | --- |
| 直连规则.list | `https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E8%A7%84%E5%88%99/%E7%9B%B4%E8%BF%9E%E8%A7%84%E5%88%99.list` |
| 追剧分流.list | `https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E8%A7%84%E5%88%99/%E8%BF%BD%E5%89%A7%E5%88%86%E6%B5%81.list` |
| 直连分流转换.list | `https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E8%A7%84%E5%88%99/%E7%9B%B4%E8%BF%9E%E5%88%86%E6%B5%81%E8%BD%AC%E6%8D%A2.list` |
