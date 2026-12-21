// Loon 状态数据服务（给 Scripting「Loon 状态」小组件用，不依赖 MCP）
// 小组件请求 http://1.1.1.1/loon-status/data 时，由 Loon 请求脚本直接返回 JSON
// 数据全部来自 Loon 脚本 API 的 $config.getConfig()，不访问外网

function decodeText(s) {
  try { return decodeURIComponent(s) } catch (e) { return s }
}

function readConfig() {
  try {
    const raw = $config.getConfig()
    if (!raw) return null
    const conf = typeof raw === 'string' ? JSON.parse(raw) : raw
    return conf && typeof conf === 'object' ? conf : null
  } catch (e) {
    return null
  }
}

function selectedOf(group, conf) {
  let v = null
  try {
    const r = $config.getSelectedPolicy(group)
    if (r !== null && r !== undefined && r !== '') v = typeof r === 'string' ? r : (r.name || r.policy || null)
  } catch (e) {}
  if (!v && conf && conf.policy_select && typeof conf.policy_select === 'object') {
    v = conf.policy_select[group]
  }
  if (v && typeof v === 'object') v = v.name || v.policy || null
  if (typeof v === 'string') v = decodeText(v).trim()
  return v || null
}

// 策略组 -> 选中的子策略 -> 如果是策略组继续往下追，直到落在真正的节点上
function resolve(group, conf) {
  const groups = new Set(Array.isArray(conf.all_policy_groups) ? conf.all_policy_groups : [])
  const seen = new Set()
  let cur = group
  while (cur && !seen.has(cur)) {
    seen.add(cur)
    if (!groups.has(cur)) return cur
    const nxt = selectedOf(cur, conf)
    if (!nxt) return cur
    cur = nxt
  }
  return cur || group
}

function snapshot() {
  const conf = readConfig()
  if (!conf) return { ok: false, error: 'config_unavailable' }
  const rm = Number(conf.running_model)
  const mode = rm === 0 ? 'direct' : rm === 1 ? 'rule' : rm === 2 ? 'global' : 'unknown'
  const groups = Array.isArray(conf.all_policy_groups) ? conf.all_policy_groups : []
  let entryGroup = ''
  let node = 'DIRECT'
  if (mode === 'rule') {
    entryGroup = String(conf.final || '')
    if (entryGroup) node = resolve(entryGroup, conf)
  } else if (mode === 'global') {
    entryGroup = String(conf.global_proxy || '')
    if (entryGroup) node = resolve(entryGroup, conf)
  }
  return {
    ok: true,
    v: 1,
    t: Date.now(),
    mode: mode,
    runningModel: rm,
    node: node || '--',
    group: entryGroup,
    groups: groups.length,
    ssid: String(conf.ssid || ''),
    final: String(conf.final || ''),
    global: String(conf.global_proxy || ''),
  }
}

function respond(status, obj) {
  $done({
    response: {
      status: status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      body: JSON.stringify(obj),
    },
  })
}

if (typeof $request !== 'undefined' && $request && $request.url) {
  respond(200, snapshot())
} else {
  $done()
}
