# 技能管理与扩展接口 v1

## 管理插件如何共存

选择器保留宿主已注册的 `trigger: "/"`、`name: "skill"` 源，包装它的候选查询和选中回调。只有等待约 10 秒仍然没有该源，且宿主提供 `registerSource` 时才注册备用源。其他插件请使用下方的 `visible` 过滤候选，避免抢注同名源。卸载时选择器会撤销自己的包装，保留其他插件后来替换的函数。

管理面板使用的 `$DSH_HOME/skills-manager/state.json` 版本 1 可选。选择器只读该文件，处理用户级 `dsh` 和 `agents`，以及当前工作区的 `project-dsh` 和 `project-agents`。工作区键按管理插件的真实路径规则生成。支持 `sources`、`disabledSkills`、`enabledSkills`，以及关闭来源后在 `sourceSelections` 中保留的同目录例外。项目的 `.dsh/skills` 按管理插件 1.5.27 的规则始终启用来源，仍支持单项停用。

- 软停用的条目由原管理插件恢复。选择器的「已关闭」只管理由入口文件重命名关闭的技能。
- 其余来源仍有可用同名项时保留该名称。官方接口只有名称时，选择器无法区分同名项的具体路径。
- 重新打开 ⚡ 会刷新状态。连续输入 `/` 时按工作区合并请求，缓存约 1.5 秒。文件缺失、格式损坏、版本未知或过滤服务不可用时保留原列表。
- 这里只控制候选显示。宿主决定手写指令能否调用技能。管理插件的自定义来源、跨项目借用和目录评级可由扩展另行提供。

## 客户端示例

在 DSH 客户端插件的生命周期内注册，在卸载时调用返回的清理函数。未注册有效条目时隐藏扩展标签。示例只在用户点击后把文字追加到当前草稿，保留原文，由用户自行发送。

```js
export function apply(ctx) {
  ctx.effect(() => {
    let remove
    function mount() {
      const picker = window.dshSkillPicker
      if (picker?.version !== 1) return
      remove?.()
      remove = picker.register({
        id: 'example.review',
        label: '工作流',
        items: [{ label: '准备评审', text: '请列出需要评审的改动。' }],
        badge: (skill, sessionId) => skill.name === 'review' ? '团队' : '',
        visible: (skill, sessionId) => skill.name !== 'internal-test',
      })
    }
    window.addEventListener('dsh-skill-picker:ready', mount)
    mount()
    return () => {
      window.removeEventListener('dsh-skill-picker:ready', mount)
      remove?.()
    }
  }, 'example.review')
}
```

每个扩展需要唯一的 `id`。可按需只提供下列任意一项。

| 字段 | 行为 |
|---|---|
| `label` 与 `items` | 标签名及 `{ label, text }` 数组。只渲染纯文本。刷新时先注销，再注册新条目。 |
| `visible(skill, sessionId)` | 同步返回 `false` 从 ⚡ 和 `/` 隐藏技能。只可缩小候选范围。 |
| `badge(skill, sessionId)` | 同步返回技能名旁的短文本。空字符串表示隐藏。 |

`skill` 仅包含名称和描述的副本，`sessionId` 可能为空。请在扩展内部异步加载并缓存数据，回调只读取缓存。接口返回 404 时跳过注册即可。选择器不会代扩展连接 MCP、授予工具权限、访问第三方评级服务或自动发送草稿。
