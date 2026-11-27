# old 与当前版本功能对比报告

> Historical snapshot: this report compares `old/cjf.js` (v0.2) with the pre-v0.3 preview (v0.6). v0.3 keeps the model/view/data split but replaces `bind` with JSON Forms-style `scope`, removes the multi-form registry (one instance = one model/view/data), and adds array `detail` modes plus `options.readonly`. The v0.3 rules live in [docs/controls.md](docs/controls.md).


- **old**：`old/cjf.js`（v0.2，导出 `version: 0.3.0`）
- **current**：`cjf.js`（v0.6）
- 对比范围：浏览器端表单能力、schema 结构、控件、条件、数据收集、导航/主题、公开 API
- 不比较代码体积和压缩率

## 1. 总体结论

| 维度 | old | current |
|---|---|---|
| 设计方式 | model 和 UI hint 合在一个 JSON Schema 里 | model / view / data 分离 |
| UI 描述 | `x-format`、`x-layout`、`x-inline` 等扩展 | 独立 view 树：`form-*`、`elements`、`accordion`、`switch` |
| 校验 | 浏览器原生校验 + 后端 | 仅后端 JSON Schema，前端只显示 required 星号 |
| 表单组合 | 一个 schema；根数组可拆成多个 form | 多次 `CJF.register`，每个 form 独立 model/view/data |
| 扩展能力 | 强：API、模板、隐藏键、数组对象、多种控件 | 精简：常用控件、布局、accordion、hide/disable |
| 主题 | 内置明暗切换按钮 | 跟随 `prefers-color-scheme`；无切换按钮 |
| 代码风格 | ES5，813 行 | 现代语法，约 210 行 |

**一句话**：current 不是 old 的功能超集，而是重新设计后的精简版；old 的很多 schema 级能力被主动删掉了。

## 2. API 与表单组合

| 能力 | old | current |
|---|---|---|
| 入口 | `CJF.render(target, schema, options)` | `CJF.register(model, view, data)` + `CJF.render(root, options)` |
| target | 支持选择器字符串或 DOM 元素 | 只接收 DOM 元素 |
| 表单数量 | 根对象 = 1 个 form；根数组/`prefixItems` = 多个 form | 注册几个 schema 就有几个 form |
| 每个 form 的 model/data | 所有 form 共享同一个根 schema | 每个 form 独立 model/view/data |
| 提交 | 每个 form 单独 submit；`onSubmit(values, form)` | form 配置 `url`/`method`；button 的 `onclick` 调 `CJF.send`，直接 fetch JSON |
| 特殊提交按钮 | ✅ `x-format:button` + `x-api-addr` POST | ✅ `type:"button"` + `bind` → fetch bind 子树 |
| 收集 | `CJF.collect(form)` | `CJF.collect(form)` |
| 版本号 | `CJF.version` | 无 |
| 注册表生命周期 | 每次 render 传入 schema，无全局注册表 | 全局 `FS` 数组；没有 `clear/reset` |
| 多 root | 每次 render 独立 | 全局注册表，多 root 需要自行管理 |
| 页面标题 | 使用根 schema 的 `title` | 使用第一个 view 的 `title` |

## 3. 控件支持

### 字段文本 vs 控件文本

| 用途 | old | current |
|---|---|---|
| 字段行标签 | `title` | `label` |
| form / accordion / button 显示文字 | `title` | `title` |
| 字段无 label | 仍生成两列 row | 生成 `v[data-alone]`，控件独占一行 |

current 的 `label` 和 input 仍是两个独立控件：stacked 上下排，aligned 左右排。

| 控件 | old | current | 说明 |
|---|---|---|---|
| text | ✅ 默认 | ✅ 默认 | — |
| number | ✅ | ✅ | old 有 min/max 时自动 range |
| range | ✅ `x-format:range` | ❌ | current 无 range |
| password | ✅ `x-format:password` | ❌ | current 无 password |
| color | ✅ `x-format:color` | ❌ | current 无 color |
| file | ✅ `x-format:file` | ❌ | current 无 file |
| date | ✅ `x-format:date` | ✅ `format:date` | 选择方式不同 |
| time | ✅ `x-format:time` | ✅ `format:time` | current 固定 `step=1` |
| datetime-local | ✅ `x-format:datetime-local` | ✅ `format:date-time` | current 无时区转换 |
| email | ✅ `x-format:email` | ✅ `format:email` | — |
| url | ✅ `x-format:url` | ✅ `format:uri` | — |
| select | ✅ `x-format:select` | ✅ `enum` 自动 select | old 必须显式 x-format |
| 自定义选项文字 | ✅ `x-enum` | ❌ | current 直接显示 enum 值 |
| checkbox | ✅ boolean 默认 | ✅ boolean 默认 | — |
| switch | ✅ `x-format:switch` | ✅ view `type:"switch"` | 都是 `input[type=checkbox][role=switch]` |
| radios | ✅ `x-format:radios` | ❌ | current 无 radio group |
| textarea | ❌ | ❌ | 两版都不支持 |
| button widget | ✅ `x-format:button` + `x-api-addr` | ✅ `type:"button"` + form `url`/`method`（可按 `bind` 取子树） | old 可单字段触发 API |
| form buttons | ✅ `x-buttons` | ✅ `elements` 中的 `type:"button"` | current 默认文字 Button；old Default/Submit |

### 控件属性

| 属性 | old | current |
|---|---|---|
| `readOnly` | ✅ input；checkbox/radio 例外；select 不支持 | ✅ input 用 readonly；checkbox/select 用 disabled |
| `x-disabled` | ✅ | ❌ 只能用 disable condition |
| `required` | ✅ 原生 `required` | ⚠️ 只画红色星号，不生成 required |
| `minimum` / `maximum` | ✅ | ❌ |
| `multipleOf` / step | ✅ | ❌ |
| `minLength` / `maxLength` | ✅ | ❌ |
| `pattern` | ✅ | ❌ |
| `placeholder` | ✅ `x-placeholder` | ❌ |
| `description` → title | ✅ | ❌ |
| 默认值 | ✅ schema `default` | ❌ 只从 data 读 |

## 4. 容器、数组与布局

| 能力 | old | current |
|---|---|---|
| object 分组 | ✅ `<fieldset><legend>` | ❌ 无 fieldset；由 view 树决定 |
| 标量数组 | ✅ group，按 default 条目展开 | ✅ fieldset + data 数组，数字编号 |
| 对象数组 | ✅ 支持 | ❌ 只支持标量数组 |
| 数组行标题模板 | ✅ `x-title` | ❌ |
| 数组 inline | ✅ `x-inline` | ❌ |
| 横向布局 | ⚠️ `x-inline` 仅 radios/buttons | ✅ `type:"horizontal"` |
| 数组增删 | ❌ 固定条目 | ❌ 固定 data 条目 |
| accordion | ✅ object 上 `x-format:accordion` | ✅ view `type:"accordion"` |
| 第一个 panel 默认打开 | ✅ | ✅ |
| 同时只开一个 | ✅ JS `toggle` 兜底 | ✅ 原生 `<details name>`，无 JS 兜底 |
| form 布局 | ✅ `x-layout` | ✅ form `type` |
| aligned / stacked | ✅ | ✅ |
| 自定义列比例 | ✅ `aligned-A-B` | ✅ `form-aligned-A-B` |
| 行高/控件高统一 | ❌ 由 classless CSS 决定 | ⚠️ 行布局统一，控件高度仍随 classless 主题 |

## 5. 条件、显示与数据收集

| 能力 | old | current |
|---|---|---|
| 条件语法 | JSON Schema `if` / `then` / `else` | view 字段级 `hide` / `disable` + `{if, eq}` |
| 条件位置 | object 级，可包一组字段 | 只能挂在单个 field 上 |
| 条件判断 | `const/enum/type/properties/required/min/max/minLength/maxLength/pattern` | 只比较 `get(data, if) == eq` |
| 条件动作 | then/else 显示隐藏；隐藏时 disable | hide / disable |
| show / enable | ✅ 通过 then/else 表达 | ❌ 只支持 hide / disable |
| 条件分组 | ✅ `then`/`else` 可包含多个字段 | ❌ 需要给每个字段重复写条件 |
| 隐藏字段是否提交 | ❌ 隐藏时 disable，collect 跳过 disabled | ✅ 仍然收集 |
| `x-hidden` | ✅ 从提交中删除该 key，子字段上提 | ❌ 无 |
| 计算字段 | ✅ `x-template` + `x-watch` | ❌ |
| 依赖刷新 | input/change/reset | input |
| 条件初始状态 | render 后 refresh | render 后 refresh |

### 关键行为差异

- old 的隐藏是“真正从表单值里拿掉”；current 只是视觉隐藏，`collect()` 仍会返回。
- old 的条件可以包住一组字段；current 必须逐字段写 `hide/disable`。
- old 可以表达“否则显示另一组”；current 没有 then/else。
- current 的 `eq` 支持 boolean/number/string，但用字符串比较，`false` 和 `"false"` 不区分。

## 6. 导航、主题、CSS

| 能力 | old | current |
|---|---|---|
| 页头 | 注入到 `body`，独立 header | render 到 root 内 |
| 汉堡菜单 | ✅ | ✅ |
| 表单切换 | `display:none` | `hidden` 属性 |
| 主题切换按钮 | ✅ 太阳/月亮，支持 OS 初始值 | ❌ |
| 深色模式 | ✅ 手动 + OS | ✅ 仅 `color-scheme: light dark` + 外部 CSS |
| 窄屏标题栏遮挡 | 不透明背景 | ≤520px 不透明；宽屏透明 |
| CSS 注入 | ✅ JS 注入 `<style>` | ❌ 生成的 HTML 直接内联 `<style>` |
| CSS 变量依赖 | 使用 `--pico-*` 和 fallback | 不使用 `--pico-*` |
| classless CSS | 必需（主题） | 仍需外部主题；布局 CSS 内联在生成 HTML |
| ID 前缀 | `cjf-` | 无前缀，使用清洗后的 data path |

## 7. 高级能力

| 能力 | old | current |
|---|---|---|
| API 按钮 POST | ✅ `x-format:button` + `x-api-addr` + `options.request` | ✅ 统一 `CJF.send` fetch；无 `options.request`/响应渲染 |
| 提交时 POST 整个表单 | ❌ 仅 button widget | ✅ `type:"button"` 无 `bind` 且 form 配置了 `url` |
| 表单内 JSON 预览 | ✅ 每个 form 内 `<pre hidden>` | ❌ 由页面 `#out` 自己处理 |
| 多 form 独立数据 | ❌ 共享一个根 schema/data | ✅ 每个注册 schema 独立 |
| 多 form 独立模型 | ❌ | ✅ |
| 嵌套对象 | ✅ fieldset | ✅ view/field path，支持读取，但无 fieldset 视觉分组 |
| 根数组多表单 | ✅ | ❌ 用 register 替代 |
| 只读数组对象 | ✅ | ⚠️ model/data 可放，但 view 不能渲染对象数组 |
| 新增/删除数组项 | ❌ | ❌ |
| 浏览器原生校验 | ✅ | ❌ |

## 8. current 相对 old 的新增/保留

- model / view / data 分离
- 每个 form 独立 model/view/data
- `CJF.register` 多 schema 组合
- view 级 `form-stacked` / `form-aligned` / `form-aligned-A-B`
- view 级 accordion，原生 `<details name>` 互斥
- view 级 `type:"switch"`
- 字段级 hide/disable 条件
- 统一 CSS（生成 HTML 内联），且不依赖 `--pico-*`
- 统一行高/控件高
- 窄屏标题栏不透明，避免内容覆盖

## 9. current 相对 old 删除的能力

- `x-format` 的大部分控件：range、password、color、file、radios、button
- `x-enum` 自定义选项文字
- `x-inline`
- `x-hidden` 及子字段上提
- `x-template` / `x-watch` 计算字段
- `options.request` 回调；`x-api-addr` 改为 form 的 `url`/`method` + `CJF.send`
- 完整 `if/then/else` JSON Schema 条件
- 原生 required/min/max/step/minLength/maxLength/pattern 校验
- 对象 fieldset/legend 视觉分组
- 数组对象、数组 inline、数组行标题模板
- 主题切换按钮
- `CJF.version`
- 根数组直接生成多表单

## 10. 迁移/使用建议

| 场景 | 建议 |
|---|---|
| 需要旧 schema 的 `x-format` 丰富控件 | 继续用 old，或把对应控件逐步迁到 view |
| 需要多 form 独立 schema | 用 current 的 `CJF.register` |
| 需要条件成组显示/隐藏 | current 需要包一层，或补 container 条件 |
| 需要隐藏字段不提交 | current 不支持；需要扩展 collect 或使用 disable |
| 需要前端校验 | current 不提供，必须后端校验 |
| 需要 API 按钮 | current 用 form 的 `url`/`method` + `type:"button"`，可加 `bind` 取子树 |
| 需要旧主题切换 | current 需要应用层自己加按钮 |
| 需要对象数组 | current 需要扩展数组渲染；目前只支持标量数组 |

## 11. 最终判断

- **old 更像完整表单框架**：schema 驱动、控件多、条件强、支持单字段 API、能处理复杂数组。
- **current 更像精简表单渲染器**：model/view 清晰、多 schema 组合方便、统一 fetch，但主动放弃了大量高级能力。
- 如果需求集中在“普通字段 + 布局 + accordion + 少量条件 + 独立多表单 + 统一 fetch”，current 足够且更易维护。
- 如果需要 old 的控件集、条件组合、隐藏键、计算字段或单字段 button widget，current 需要补回相应模块，不能直接替换。
