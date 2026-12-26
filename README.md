# dsh-skill-picker

[![npm version](https://img.shields.io/npm/v/dsh-skill-picker.svg)](https://www.npmjs.com/package/dsh-skill-picker)
[![license](https://img.shields.io/npm/l/dsh-skill-picker.svg)](https://github.com/a735624258/dsh-skill-picker/blob/main/LICENSE)

**[Русский](README.ru.md)** · **[扩展接口](docs/extensions.md)**

> **给 DSH 的输入框加一个 ⚡ 按钮：点开是你装过的全部技能（带说明），搜一下、点一下，`/技能名` 就进了发送框，DSH 自己把技能加载起来执行。**

**English** — A skill picker for the DSH Web GUI. A ⚡ button in the composer lists every installed skill with its description; picking one inserts the official `/skill-name` gesture into your draft, so DSH loads that skill with your message.

| | |
|---|---|
| 当前版本 | v0.6.0 |
| 许可 | MIT |
| 平台 | DSH 网页端 / 桌面端（Electron）/ 手机浏览器 |
| 内核 | DSH `0.1.x`、`0.2.x` 和部分 `0.3.0` 候选版（见 [4.4](#44-兼容性与注意事项)） |

---

## 1、为什么要做

DSH 本来就会认 `/技能名` 这个手势 —— 你在消息里写 `/ji-zhang 午饭 12 块`，它自动加载「记账」技能来执行。**官方只配了一个 `/` 补全，而它靠两样东西：**

1. **前缀匹配** —— 你得打对技能名的开头几个字母
2. **你的记忆** —— 装了五六十个技能，谁记得住每个叫什么

于是最常见的场面是：明明装了「备份记忆」，却想不起来它叫 `backup-memory`，翻不到就放弃了。

## 2、它做什么

![dsh-skill-picker 技能面板：搜索框、置顶与最近使用分组、右键管理菜单](docs/skill-picker-panel.png)

1. **看得见** —— 输入框旁边一个 ⚡，点开是全部技能 + 完整描述
2. **搜得到** —— 中文、拼音（`jiyi` / `ji yi` / `jy`）、英文都行，技能名和描述一起搜
3. **选得快** —— 最近使用靠前、可手动置顶、`↑↓` + `Enter` 全程键盘
4. **管得了** —— 右键（手机长按）：置顶 / 关闭 / 在文件管理器中定位 / 卸载（移入备份，可撤回）
5. **到处一致** —— 置顶和最近使用在桌面端、网页端、手机之间共用同一份

**它和官方 `/` 补全不冲突，可以同时用**：记得住名字用官方，记不住用它。

## 3、怎么用

1. 看输入框右下角（模型选择器旁边），点 **⚡**
2. 敲关键字（中文 / 拼音 / 英文），列表实时过滤；也可以直接 `↑↓` 翻
3. 点中技能（或按 `Enter`）—— 发送框里出现 `/技能名 `，**光标停在末尾**
4. 接着把话说完，回车发送 —— DSH 自动加载这个技能

例子：点 ⚡ → 搜 `jiyi` → 点 `/ji-zhang` → 打上「今天午饭 12 块」→ 发送。

右侧栏展开后，面板会跟随对话区。窄屏上按钮被挡住时可以按 **Alt+K**。鼠标停在技能名或描述上可看全文，已关闭列表也支持。

| 操作 | 效果 |
|---|---|
| 点 ⚡ 或 `Alt+K` | 打开技能面板并聚焦搜索框 |
| `↑` `↓` / `Enter` / `Esc` | 选择 / 插入 / 关闭 |
| 右键技能行（手机长按 500ms） | 管理菜单：置顶 / 关闭 / 定位 / 卸载 |
| 面板右下角「已关闭 N」 | 查看并恢复被关闭的技能 |
| 输入框直接打 `/` | 官方斜杠菜单（本插件同样增强了它的匹配与排序） |

快捷键按浏览器分别配置：在开发者工具控制台运行 `localStorage.setItem('dsh-skill-picker:shortcut', 'Ctrl+Shift+K')` 设置组合键；修饰键支持 `Ctrl`、`Alt`、`Shift`、`Meta`，以 `+` 分隔，字母键使用物理键位。设置为 `off` 关闭快捷键，运行 `localStorage.removeItem('dsh-skill-picker:shortcut')` 恢复默认 `Alt+K`。若组合键被浏览器或宿主抢先处理，请换一个组合。

## 4、安装

### 4.1 按使用环境安装

**桌面端**请在 DeepSeek Harness 的插件管理页查找 `dsh-skill-picker`，安装或更新后核对版本号。DSH 0.3.0-rc.4 的 `desktop` 配置由 Electron 管理，命令行无法修改。

**网页端**请用 DSH 的插件命令。宿主提供运行依赖，在空目录直接运行 `npm install` 可能遇到依赖冲突。

1. **从 [npm](https://www.npmjs.com/package/dsh-skill-picker/v/0.6.0) 安装指定版本**
   ```sh
   dsh plugin --profile web add dsh-skill-picker@0.6.0
   ```
2. **从安装包安装**。从 [GitHub Release](https://github.com/a735624258/dsh-skill-picker/releases/tag/v0.6.0) 下载 `dsh-skill-picker-0.6.0.tgz`，在下载目录运行以下命令。
   ```sh
   dsh plugin --profile web add ./dsh-skill-picker-0.6.0.tgz
   ```
3. **要改代码** —— clone 下来用 link 模式装
   ```sh
   git clone https://github.com/a735624258/dsh-skill-picker.git
   dsh plugin --profile web add link:/path/to/dsh-skill-picker
   ```

使用裸包名安装时，包管理器的版本发布时间限制可能导致旧版被选中。安装后请在插件页核对版本。

### 4.2 装完必须重启

host 路由是**进程启动时加载**的，只开个新标签页不生效：

| 你用的是 | 怎么重启 |
|---|---|
| 网页端 | 重启 `dsh web` 进程，必要时 `Ctrl+F5` 硬刷 |
| 桌面端 | 重启 `DeepSeek Harness.exe` 进程 |

### 4.3 网络与卸载

1. HTTPS 慢或不通 → 改用 SSH：`git clone git@github.com:a735624258/dsh-skill-picker.git`
2. 想让 pnpm 一律走 SSH：`git config --global url."git@github.com:".insteadOf "https://github.com/"`
3. `dsh` 被 PowerShell 执行策略挡下 → `powershell -ExecutionPolicy Bypass -Command "dsh plugin --profile web add link:C:\path\to\dsh-skill-picker"`
4. 卸载：`dsh plugin --profile web remove dsh-skill-picker`

### 4.4 兼容性与注意事项

| 内核版本 | 状态 |
|---|---|
| `0.1.0-rc.6` ~ `0.1.x` | 支持 |
| `0.2.0-rc.1` / `rc.2` 及 `0.2.x` | 支持（当前主用、实测） |
| `0.3.0-rc.2` / `0.3.0-rc.4` | Windows 11 上用独立 Web 配置验证过 ⚡ 和 `/`，未覆盖全部 Electron 构建 |
| `1.0.0` 及以上 | 需要重新确认 |

1. **peer 范围写得宽是故意的** —— `^0.1.0-rc.6 || >=0.2.0-rc.1 <1.0.0-0`。内核包与内核锁步同版本，钉死一个小版本线会让插件在内核升级时被**误拒**（日志一句 `skipping profile bundle`，表现是 ⚡ 按钮凭空消失）
2. **技能读哪些目录** —— 项目级 `<工作区>/.dsh/skills`、`<工作区>/.agents/skills`；用户级 `~/.dsh/skills`、`~/.agents/skills`（`$DSH_AGENTS_HOME` 可覆盖）；同名时项目级优先
3. **符号链接 / Junction 型技能会被跟随读取**；`user-invocable: false` 的技能不列出（列出来点了也会被官方静默跳过）
4. **桌面端无需任何手工处理**（v0.5.15 起）：官方技能 UI 在 `app.asar` 里还是普通目录都不影响
5. **手机端需配套** —— `dsh-pocket` 的「切会话不抢焦点」补丁与本插件的 `window.__dshSkillPickerFocusing` 豁免牌是一对，只装一边会出现「切会话抢焦点」或「插完技能光标不回」
6. **暂不支持**自定义技能目录（官方 `customSkillDirs`）—— 欢迎 PR

### 4.5 管理插件和扩展

如果安装了 `@michengai/dsh-skills-manager`，重新打开 ⚡ 后将按管理面板状态隐藏软停用的技能。`/` 菜单共用这套过滤。软停用项请回到原管理面板恢复。选择器不会改写管理插件的状态文件。

官方技能菜单缺失时，等待约 10 秒，选择器会在支持注册的宿主上补上技能分组。其他插件可以增加工作流标签、短标记或候选过滤，详见[扩展示例与兼容范围](docs/extensions.md)。

## 5、它是怎么做到的

```
[客户端]  输入框旁的 ⚡ 按钮
             ↓ 取技能列表（先官方 skills API，失败回退宿主扫描）
[宿主]    技能目录 → 名字 + 描述
             ↓ 你点选
[客户端]  把 "/技能名 " 追加进发送框
             ↓ 发送
[DSH]     agent/pre-step 认出 /技能名 手势 → 加载技能 → 执行
```

**本插件只补 UI 这一层**，加载与执行走 DSH 官方既有机制（`dsh-tool-skill` 扫描用户消息里的 `/kebab-case-name`），不碰 agent、不改官方代码。

1. **列表两条路** —— 优先走官方宿主 skills API（`remote.skills.list`，与官方 `/` 补全同源、自动含用户级 + 项目级），不可用时回退到宿主扫描路由
2. **`/` 菜单的模糊 + 拼音**（v0.5.15 起）—— 运行时接管官方触发源，**一个文件都不动**。原因：官方不允许注册同名 `/` 源（重名直接抛错），而改官方文件在 `app.asar` / pnpm 硬链接 / 悬空软链下会静默失效
3. **技能管理路由有三道闸** —— 必须带 `x-dsh-skill-picker: 1` 自定义头；客户端只报技能名、路径由宿主自己查；路径必须恰好落在已知技能根的一层之下。**「卸载」从不删除**，只移进 `$DSH_HOME/skill-backups/`
4. **出错不拖垮** —— 插槽缺失时静默跳过，扫描失败返回空列表，状态同步失败退化成纯本地

## 6、开发

```sh
npm install                                    # 装依赖
npm run build                                  # src/ → lib/（client bundle 必须打成 __ModuleLoader__ 握手）
dsh plugin --profile web add link:$PWD         # link 模式装进 web profile，改源码即生效
node --test                                    # 测试
```

> ⚠️ 改完源码**必须 `npm run build`**：`lib/client.js` 是构建产物，ESM 源码不能直接当 client bundle 加载（DSH web shell 要求 `window.__ModuleLoader__.load({ id, factory })` 握手格式），否则启动报 `loaded without registering "dsh-skill-picker"`。

```
dsh-skill-picker/
├── package.json            # dsh.bundle.patch + dsh.client 声明 + 兼容性表
├── cordis.patch.yml        # bundle patch：把插件行插进 web profile
├── build.mjs               # esbuild 构建：host ESM + client CJS
├── locale/                 # 官方插件页显示的名字与说明（en 为锚点，zh 为中文）
├── src/
│   ├── index.js            #   host：技能目录路由 + agent 引导段
│   ├── skill-ops.js        #   host：关闭 / 开启 / 定位 / 卸载 / 撤回
│   ├── patch-ui-skill.js   #   host：旧文件补丁（默认关闭）+ 自动还原
│   ├── dir-entry.js        #   目录项读取（跟随符号链接 / Junction）
│   └── client/
│       ├── index.jsx       #   client：⚡ 面板（搜索 / 分组 / 排序 / 右键菜单）
│       ├── slash-source.js #   client：`/` 菜单的运行时接管
│       ├── shared-state.js #   client：跨端共享的置顶 / 最近使用
│       └── session-view.js #   client：会话身份与工作区 cwd
├── lib/                    # 构建产物（勿手改）
├── test/                   # node --test 用例（8 个文件）
└── docs/                   # 截图
```

测试最近一次结果：**88 用例 / 87 通过 / 1 跳过 / 0 失败**（跳过那条需要 Windows 建符号链接的权限）。

`locale/` 是给官方看的：插件页和「设置 → 内置插件」用 `meta.title` / `meta.description` 显示名字与一行说明，并且搜索框认这两个字段。官方拿 `en.json` 当目录锚点，所以两个文件都得有 —— 只放 `zh.json` 会被整份忽略；`exports` 里也要放行 `./locale/*`，否则解析器取不到。

---

## 更新日志

- **v0.6.0** 支持 Alt+K、侧栏避让、右键菜单边界、悬停全文、中英俄界面、管理状态同步和扩展接口。
- **v0.5.31** 修复右键菜单位置，兼容未提供 ReactDOM 的宿主。
- **v0.5.30** 官方源缺失时补上斜杠菜单的技能分组。

[完整更新日志](CHANGELOG.md)

---

MIT License · [LICENSE](LICENSE)
