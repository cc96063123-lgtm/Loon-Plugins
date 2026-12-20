# Loon 小黑盒每日自动签到

一个 Loon 插件 + 两个脚本：打开小黑盒 App 自动保存登录态，每天 **00:05** 自动签到并推送通知。

## 安装

在 Loon 中把下面的插件地址添加到「插件」：

```
https://raw.githubusercontent.com/cc96063123-lgtm/Loon-Plugins/main/xiaoheihe-sign.lpx
```

安装后：

1. 打开一次**小黑盒 App**（进入首页即可），插件会通过 MITM 自动捕获登录 Cookie 并保存到 Loon 本地存储（`heybox_auth_v1`）。
2. 之后每天 00:05 自动执行签到，结果通过 Loon 通知提示（例如「恭喜你签到成功，已获得 55H币」或「今日已签到」）。
3. Loon 需要保持后台运行且 VPN 开启（cron 由 Loon 触发）。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `xiaoheihe-sign.lpx` | Loon 插件：注册请求脚本（抓登录态）、每天 00:05 的 cron（签到）、MITM 域名 `api.xiaoheihe.cn` |
| `heybox_cookie.js` | http-request 脚本：从 `api.xiaoheihe.cn` 请求的 Cookie / query 中提取 `pkey`、`x_xhh_tokenid`、`heybox_id`、`device_id` 并保存 |
| `heybox_sign.js` | cron 脚本：读取登录态 → 本地生成签名 → 调 `/task/sign_v3/sign` → 轮询 `/task/sign_v4/get_sign_state` → 通知结果 |

## 原理（简要）

小黑盒 App 接口需要 `hkey`（签名）与 `_rnd` 两个校验参数。本脚本在本地按 **Android 1.3.402** 的签名协议计算（HMAC-SHA512 + 定制 SHA-512 + CRC32），请求参数声明 `version=1.3.402`，并使用你账号的 Cookie（`pkey`、`x_xhh_tokenid`）与设备标识（`heybox_id`、`device_id`）。这样无需依赖第三方签名服务。

> 仅用于个人账号每日签到的自动化，Cookie 只保存在本机 Loon 持久化存储中，不会上传到任何服务器。

## 常见问题

- **没有收到通知 / 提示「未找到登录态」**：打开一次小黑盒 App 首页，让插件捕获登录态。若仍未捕获，确认 Loon 已开启 MITM 且证书可用。
- **提示「登录态已失效」**：在小黑盒 App 里重新登录，再打开一次首页即可刷新。
- **修改签到时间**：编辑插件里的 `cron "0 5 0 ? * *"`，格式为 `秒 分 时 日 月 周`。
