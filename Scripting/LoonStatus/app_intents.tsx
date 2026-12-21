import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

// 点小组件上的 ↻ 按钮时执行：让 WidgetKit 立即重新加载时间线（重新跑 widget.tsx 拉最新数据）
export const RefreshLoonIntent = AppIntentManager.register({
  name: "RefreshLoonStatus",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: any) => {
    Widget.reloadAll()
  },
})
