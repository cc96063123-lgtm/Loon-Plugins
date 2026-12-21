import { Button, Capsule, HStack, Image, Spacer, Text, VStack, Widget } from "scripting"
import { RefreshLoonIntent } from "./app_intents"

const LOON_URL = "http://127.0.0.1:9270/mcp"
const LOON_TOKEN = "Bearer b49271632e67d16268385ab9225184fd681d0b8d399dc0724baf6cc59dec7707"

const LOON_LOGO = FileManager.iCloudDocumentsDirectory + "/scripts/Loon Status/loon-logo.png"
const BALLOON_ORANGE = FileManager.iCloudDocumentsDirectory + "/scripts/Loon Status/balloon-orange.png"
const BALLOON_BLUE = FileManager.iCloudDocumentsDirectory + "/scripts/Loon Status/balloon-blue.png"
const BALLOON_RED = FileManager.iCloudDocumentsDirectory + "/scripts/Loon Status/balloon-red.png"

async function loonCall(name: string, args: any = {}) {
  const res = await fetch(LOON_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json, text/event-stream",
      "Authorization": LOON_TOKEN,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/call", params: { name, arguments: args } }),
    allowInsecureRequest: true,
    timeout: 12,
  })
  const raw = await res.text()
  let body = raw.trim()
  if (body.startsWith("event:") || body.includes("\ndata:")) {
    const m = body.match(/data:\s*(\{[\s\S]*\})/)
    if (m) body = m[1]
  }
  const msg = JSON.parse(body)
  if (msg.error) throw new Error(msg.error.message || "MCP error")
  const result = msg.result || {}
  if (result.structuredContent !== undefined) return result.structuredContent
  const t = result.content && result.content[0] && result.content[0].text
  return t ? JSON.parse(t) : result
}

type LoonModel = {
  ok: boolean
  source: string
  ssid: string
  mode: string
  modeColor: string
  balloon: string
  node: string
  nodeShort: string
  memPct: string
  memMB: string
  dl: string
  ul: string
  count: string
  rejected: string
  groups: string
  time: string
}

function shortNode(n: string) {
  if (!n) return "--"
  const s = n.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "").trim()
  const parts = s.split("|")
  return (parts[0] || s).trim()
}

function fmtInt(n: any) {
  const v = Number(n)
  if (!isFinite(v)) return "--"
  return v.toLocaleString("en-US")
}

function fmtBytes(n: any) {
  const v = Number(n)
  if (!isFinite(v) || v < 0) return "--"
  if (v < 1024) return v + " B"
  if (v < 1048576) return (v / 1048576 < 1 ? (v / 1024).toFixed(1) + " KB" : (v / 1048576).toFixed(1) + " MB")
  if (v < 1073741824) return (v / 1048576).toFixed(1) + " MB"
  return (v / 1073741824).toFixed(2) + " GB"
}

async function fetchPluginData(): Promise<any> {
  const res = await fetch("http://1.1.1.1/loon-status/data?t=" + Date.now(), {
    headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    allowInsecureRequest: true,
    timeout: 8,
  })
  if (!res.ok) throw new Error("plugin " + res.status)
  const txt = await res.text()
  const j = JSON.parse(txt)
  if (!j || !j.ok) throw new Error((j && j.error) || "plugin error")
  return j
}

function applyMode(d: LoonModel, fm: string) {
  const MODES: any = {
    rule: { label: "自动分流", color: "#EC9D55", balloon: BALLOON_ORANGE },
    direct: { label: "全局直连", color: "#6479F3", balloon: BALLOON_BLUE },
    global: { label: "全局代理", color: "#D85830", balloon: BALLOON_RED },
    proxy: { label: "全局代理", color: "#D85830", balloon: BALLOON_RED },
  }
  const mm = MODES[fm] || { label: fm || "--", color: "#5AC8FA", balloon: BALLOON_ORANGE }
  d.mode = mm.label
  d.modeColor = mm.color
  d.balloon = mm.balloon
}

async function collect(): Promise<LoonModel> {
  const d: LoonModel = {
    ok: false,
    source: "none",
    mode: "--",
    modeColor: "#5AC8FA",
    balloon: BALLOON_ORANGE,
    ssid: "--",
    node: "--",
    nodeShort: "--",
    memPct: "--",
    memMB: "--",
    dl: "--",
    ul: "--",
    count: "--",
    rejected: "--",
    groups: "--",
    time: "--",
  }
  const now = new Date()
  d.time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0")

  // ① Loon 插件通道（不依赖 MCP）：请求被 Loon 的「Loon 状态」插件拦截返回 JSON
  let plug: any = null
  try { plug = await fetchPluginData() } catch (e) { plug = null }
  if (plug) {
    d.ok = true
    d.source = "plugin"
    applyMode(d, String(plug.mode || ""))
    if (plug.node) { d.node = String(plug.node); d.nodeShort = shortNode(d.node) }
    if (plug.groups !== undefined && plug.groups !== null) d.groups = String(plug.groups)
    if (plug.ssid) d.ssid = String(plug.ssid)
  }

  // ② MCP 通道（可选，补充流量/内存/请求数等统计）
  let mcpErr: any = null
  try {
    const status: any = await loonCall("loon_status")
    const memory: any = await loonCall("loon_memory")
    const ruleStats: any = await loonCall("loon_rule_stats")
    const pol: any = await loonCall("loon_policy_list", { limit: 100 })
    let stats: any = null
    try { stats = await loonCall("loon_request_stats") } catch (e) { stats = null }

    d.ok = true
    d.source = "mcp"
    applyMode(d, String(status.flowMode || ""))

    if (memory && typeof memory.usedBytes === "number") {
      const used = memory.usedBytes
      const avail = typeof memory.availableBytes === "number" ? memory.availableBytes : 0
      const total = used + avail
      d.memPct = total > 0 ? Math.round((used / total) * 100) + "%" : "--"
      d.memMB = (used / 1048576).toFixed(1) + " MB"
    }

    if (ruleStats) {
      let rej = 0
      const pols = ruleStats.policies || {}
      for (const k in pols) {
        if (k.indexOf("REJECT") === 0) rej += Number(pols[k]) || 0
      }
      d.rejected = rej > 0 ? fmtInt(rej) : "--"
    }

    if (stats && stats.error === undefined) {
      d.dl = fmtBytes(stats.downloadBytes)
      d.ul = fmtBytes(stats.uploadBytes)
      d.count = fmtInt(stats.count)
      d.rejected = fmtInt(stats.rejected)
    }

    const items: any[] = (pol && pol.items) || []
    if (pol && typeof pol.total === "number") d.groups = String(pol.total)

    try {
      const names = items.map((x: any) => x.name)
      let cur = "兜底"
      for (let i = 0; i < 6; i++) {
        const g: any = await loonCall("loon_policy_get", { group: cur, limit: 1 })
        const sel = String(g.selected || "")
        if (!sel) break
        if (names.indexOf(sel) >= 0) { cur = sel; continue }
        d.node = sel
        d.nodeShort = shortNode(sel)
        break
      }
    } catch (e) {}
  } catch (e: any) {
    mcpErr = e
  }

  if (d.source !== "mcp" && !plug) {
    throw new Error(mcpErr && mcpErr.message ? mcpErr.message : "无法连接")
  }
  return d
}

function Dot({ color, size = 6 }: { color: string; size?: number }) {
  return <Text font={size} foregroundStyle={color}>●</Text>
}

function Metric({ color, label, value, sub }: { color: string; label: string; value: string; sub?: string }) {
  return <VStack spacing={1} alignment="leading">
    <HStack spacing={4}>
      <Dot color={color} />
      <Text font={10} foregroundStyle="#A9B4C4" lineLimit={1}>{label}</Text>
    </HStack>
    <Text font={17} fontWeight="bold" foregroundStyle="#FFFFFF" lineLimit={1}>{value}</Text>
    {sub
      ? <Text font={10} foregroundStyle="#A9B4C4" lineLimit={1}>{sub}</Text>
      : null}
  </VStack>
}

function MiniStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return <VStack spacing={1} alignment="leading">
    <Text font={9} foregroundStyle="#A9B4C4" lineLimit={1}>{label}</Text>
    <Text font={11} fontWeight="semibold" foregroundStyle={color || "#E6ECF5"} lineLimit={1}>{value}</Text>
  </VStack>
}

function LoonMedium({ d }: { d: LoonModel }) {
  const mcp = d.source === "mcp"
  return <VStack spacing={6} alignment="leading">
    <HStack spacing={6}>
      <Image filePath={LOON_LOGO} resizable scaleToFit frame={{ width: 20, height: 20 }} />
      <Text font={15} fontWeight="bold" foregroundStyle="#FFFFFF">Loon</Text>
      <Text
        font={10}
        fontWeight="semibold"
        foregroundStyle="#0B1220"
        padding={{ horizontal: 7, vertical: 2 }}
        background={<Capsule fill={d.modeColor} />}
      >{d.mode}</Text>
      <Spacer />
      <Dot color={d.ok ? "#30D158" : "#FF453A"} size={7} />
      <Text font={11} fontWeight="medium" foregroundStyle="#D6E4F7" lineLimit={1}>{d.nodeShort}</Text>
      <Text font={11} foregroundStyle="#9AA6B8">{d.time}</Text>
      <Button intent={RefreshLoonIntent(undefined)} buttonStyle="plain">
        <Image filePath={d.balloon} resizable scaleToFit frame={{ width: 13, height: 18 }} />
      </Button>
    </HStack>

    {mcp
      ? <HStack spacing={4}>
          <Metric color="#30D158" label="累计下载" value={d.dl} />
          <Spacer />
          <Metric color="#FF9F0A" label="累计上传" value={d.ul} />
          <Spacer />
          <Metric color="#5AC8FA" label="内存" value={d.memPct} sub={d.memMB} />
        </HStack>
      : <HStack spacing={4}>
          <Metric color="#30D158" label="出口节点" value={d.nodeShort} />
          <Spacer />
          <Metric color="#5AC8FA" label="策略组" value={d.groups} sub="组" />
          <Spacer />
          <Metric color="#FF9F0A" label="WiFi" value={d.ssid} />
        </HStack>}

    <Spacer />

    {mcp
      ? <HStack spacing={0}>
          <MiniStat label="出口" value={d.nodeShort} />
          <Spacer />
          <MiniStat label="节点" value={d.ok ? "在线" : "离线"} color={d.ok ? "#30D158" : "#FF453A"} />
          <Spacer />
          <MiniStat label="请求数" value={d.count} />
          <Spacer />
          <MiniStat label="已拦截" value={d.rejected} color="#FF9F0A" />
        </HStack>
      : null}

    <HStack spacing={5}>
      <Image systemName="link" font={10} foregroundStyle="#A9B4C4" />
      <Text font={10} foregroundStyle="#A9B4C4">Proxy</Text>
      <Text font={11} fontWeight="medium" foregroundStyle="#E6ECF5" lineLimit={1}>{d.node}</Text>
      <Spacer />
      <Text font={10} foregroundStyle="#A9B4C4">{d.groups} 组</Text>
      {mcp
        ? <Text font={10} foregroundStyle="#FF9F0A">拦截 REJECT</Text>
        : <Text font={10} foregroundStyle="#A9B4C4">插件通道</Text>}
    </HStack>
  </VStack>
}

function LoonSmall({ d }: { d: LoonModel }) {
  const mcp = d.source === "mcp"
  return <VStack spacing={4} alignment="leading">
    <HStack spacing={5}>
      <Image filePath={LOON_LOGO} resizable scaleToFit frame={{ width: 20, height: 20 }} />
      <Text font={13} fontWeight="bold" foregroundStyle="#FFFFFF">Loon</Text>
      <Spacer />
      <Dot color={d.ok ? "#30D158" : "#FF453A"} size={6} />
      <Button intent={RefreshLoonIntent(undefined)} buttonStyle="plain">
        <Image filePath={d.balloon} resizable scaleToFit frame={{ width: 11, height: 16 }} />
      </Button>
    </HStack>
    <Text font={10} fontWeight="semibold" foregroundStyle={d.modeColor} lineLimit={1}>{d.mode}</Text>
    <Text font={12} fontWeight="semibold" foregroundStyle="#E6ECF5" lineLimit={1}>{d.nodeShort}</Text>
    <Spacer />
    {mcp
      ? <HStack spacing={4}>
          <Text font={11} fontWeight="bold" foregroundStyle="#30D158">{d.dl === "--" ? "--" : "↓" + d.dl.replace(" ", "")}</Text>
          <Spacer />
          <Text font={11} fontWeight="bold" foregroundStyle="#FF9F0A">{d.ul === "--" ? "--" : "↑" + d.ul.replace(" ", "")}</Text>
        </HStack>
      : <HStack spacing={4}>
          <Text font={11} fontWeight="bold" foregroundStyle="#E6ECF5">{d.groups} 组</Text>
          <Spacer />
          <Text font={10} fontWeight="semibold" foregroundStyle="#A9B4C4" lineLimit={1}>{d.ssid}</Text>
        </HStack>}
    {mcp
      ? <HStack spacing={4}>
          <Text font={12} fontWeight="bold" foregroundStyle="#5AC8FA">{d.memPct}</Text>
          <Text font={9} foregroundStyle="#A9B4C4">内存</Text>
          <Spacer />
          <Text font={11} fontWeight="semibold" foregroundStyle="#FF9F0A">{d.rejected}</Text>
          <Text font={9} foregroundStyle="#A9B4C4">拦截</Text>
        </HStack>
      : <HStack spacing={4}>
          <Text font={10} fontWeight="semibold" foregroundStyle="#30D158">在线</Text>
          <Spacer />
          <Text font={9} foregroundStyle="#A9B4C4">插件通道</Text>
        </HStack>}
  </VStack>
}

function LoonWidgetView({ d }: { d: LoonModel }) {
  const isSmall = Widget.family === "systemSmall"
  return <VStack
    spacing={0}
    alignment="leading"
    padding={{ horizontal: 14, vertical: 12 }}
    frame={Widget.displaySize}
    background="rgba(29, 51, 82, 0.85)"
  >
    {isSmall ? <LoonSmall d={d} /> : <LoonMedium d={d} />}
  </VStack>
}

function ErrorView({ message }: { message: string }) {
  return <VStack spacing={6} alignment="leading" padding={16} frame={Widget.displaySize} background="rgba(29, 51, 82, 0.85)">
    <HStack spacing={6}>
      <Image systemName="exclamationmark.triangle.fill" font={14} foregroundStyle="#FF9F0A" />
      <Text font={14} fontWeight="bold" foregroundStyle="#FFFFFF">Loon 未连接</Text>
    </HStack>
    <Text font={11} foregroundStyle="#A9B4C4" lineLimit={4}>{message}</Text>
    <Spacer />
    <Text font={10} foregroundStyle="#A9B4C4">请确认 Loon VPN 运行中，且插件「Loon 状态」已启用</Text>
  </VStack>
}

async function runWidget() {
  let d: LoonModel
  try {
    d = await collect()
  } catch (e) {
    Widget.present(<ErrorView message={String(e)} />, {
      reloadPolicy: { policy: "after", date: new Date(Date.now() + 5 * 60 * 1000) },
    })
    return
  }
  Widget.present(<LoonWidgetView d={d} />, {
    reloadPolicy: { policy: "after", date: new Date(Date.now() + 5 * 60 * 1000) },
  })
}

runWidget()
