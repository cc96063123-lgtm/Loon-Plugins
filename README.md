# Loon-Plugins

Loon 插件与分流规则合集。

## 快速入口（点这里进）

- 🧩 **插件**
  - [小黑盒每日自动签到（xiaoheihe-sign.lpx）](插件/xiaoheihe-sign.lpx)
  - [heybox_cookie.js](插件/heybox_cookie.js) · [heybox_sign.js](插件/heybox_sign.js)
  - [油价查询（youjia.lpx）](插件/youjia.lpx)
  - [youjia.js](插件/youjia.js) · 图标 [youjiacx.png](插件/img/youjiacx.png) · 通知图 [youjia-logo.png](插件/img/youjia-logo.png)
- 📋 **规则**
  - [直连规则.list](规则/直连规则.list)
  - [追剧分流.list](规则/追剧分流.list)
  - [直连分流转换.list](规则/直连分流转换.list)

```
。
├── 插件/
│   ├── xiaoheihe-sign.lpx   # 小黑盒每日自动签到（插件入口）
│   ├── heybox_cookie.js     # 登录态捕获脚本
│   └── heybox_sign.js       # 每日 00:05 签到脚本
└── 规则/
    ├── 直连分流转换.list
    ├── 直连规则.list
    └── 追剧分流.list
```

## 插件

### 油价查询

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/youjia.lpx
```

- 数据源 `qiyoujiage.com`，在插件设置里填「地区」（默认北京），默认每天 8:00 / 20:00 各推一次通知。
- 通知带一张油价图片（`mediaUrl` 内嵌 base64，不依赖网络），正文四行分别是 92号 / 95号 / 98号 / 柴油。
- 原版来自 [mosenwoek/proxy_app](https://github.com/mosenwoek/proxy_app)（原作者 Egern 群友 / mosen / moyan），此副本仅修改了通知图片与文字排版。

### 小黑盒每日自动签到

插件地址（Loon → 插件 → 添加）：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E6%8F%92%E4%BB%B6/xiaoheihe-sign.lpx
```

1. 安装后打开一次**小黑盒 App**（进入首页即可），插件会自动捕获登录 Cookie 并保存到 Loon 本地存储（`heybox_auth_v1`）。
2. 每天 **00:05** 自动签到，结果通过 Loon 通知提示（如「恭喜你签到成功，已获得 55H币」或「今日已签到」）。
3. Loon 需要保持后台运行且 VPN 开启（cron 由 Loon 触发）。

原理：小黑盒 App 接口需要 `hkey`（签名）与 `_rnd` 校验参数。脚本在本地按 Android 1.3.402 的签名协议计算（HMAC-SHA512 + 定制 SHA-512 + CRC32），请求时声明 `version=1.3.402`，并使用账号 Cookie（`pkey`、`x_xhh_tokenid`）与设备标识（`heybox_id`、`device_id`）。Cookie 只保存在本机 Loon 持久化存储中，不会上传到任何服务器。

## 规则

Loon → 规则 → 远程规则 里添加（或直接复制链接）：

| 规则 | 地址 |
| --- | --- |
| 直连规则.list | `https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E8%A7%84%E5%88%99/%E7%9B%B4%E8%BF%9E%E8%A7%84%E5%88%99.list` |
| 追剧分流.list | `https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E8%A7%84%E5%88%99/%E8%BF%BD%E5%89%A7%E5%88%86%E6%B5%81.list` |
| 直连分流转换.list | `https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/%E8%A7%84%E5%88%99/%E7%9B%B4%E8%BF%9E%E5%88%86%E6%B5%81%E8%BD%AC%E6%8D%A2.list` |
