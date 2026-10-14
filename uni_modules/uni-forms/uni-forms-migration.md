# uni-forms X 版迁移设计基线

> 状态：临时设计文档，仅用于 `uni-forms` 迁移期间的开发参考。
>
> 本文档不等同于最终 API 文档。组件 API、平台支持范围和校验实现稳定后，应将结论同步到正式文档，再删除本文档。

当前第一轮实现已落地：`uni-forms`、`uni-forms-item`、DB Schema 风格规则适配器和 Standard Schema 接口已建立；`uni-easyinput` 已接入字段上下文，`uni-combox` 可通过 `v-model` 参与字段收集和 submit 校验。平台构建和运行时验收仍待在 uni-app x 工具链中完成。

## 1. 迁移目标

将旧版 `uni-forms` 迁移到 uni-app x，保持旧版公开用法兼容，同时建立跨平台、可扩展的 Vue 表单协议。

核心目标：

- 使用 Vue `v-model` 作为跨平台表单数据接入方式。
- 通过 `uni-forms` 管理模型、字段注册、校验调度和表单方法。
- 通过 `uni-forms-item` 管理字段路径、label、错误信息和字段状态。
- 内置表单控件、uni-ui 控件和第三方控件都可以接入。
- 保留旧版 DB Schema 风格规则。
- 通过 Standard Schema 接入 Valibot 等校验库，但不绑定 Valibot 私有 API。
- 根节点支持调用方 `class/style`，内部节点通过 `externalClasses` 定制样式。

## 2. 不采用的方案

`uni-forms` 不应依赖以下能力作为跨端协议：

- Web Component 的原生 form-associated 机制。
- 微信小程序或其他小程序的专有表单扩展。
- 原生 `<form>` 的字段注册结果。
- 通过 `binddata` 作为第三方组件的必选接入方式。

原生 `<form>` 可以保留为语义容器，但不能作为数据源、字段注册协议或校验协议。即使去掉原生 `<form>`，`uni-forms` 的数据收集和校验也必须正常工作。

## 3. 现状

旧版实现已经具备字段注册和 `provide/inject` 基础：

- `uni-forms` 维护字段列表和内部 `formData`。
- `uni-forms-item` 注册字段、读取模型路径并执行字段校验。
- 原生控件和部分第三方控件仍需要 `binddata` 或 `setValue`。

X 版现状：

- `uni-combox` 已发出 `update:modelValue`，可通过普通 `v-model` 参与基本表单流程。
- `uni-combox` 当前没有标准 `blur` 事件，也没有表单字段上下文。
- X 版 `uni-easyinput` 已接入 `uni-forms-item` 上下文。

因此，表单控件应分为两个接入等级：

| 能力 | 只使用 `v-model` | 注入字段上下文 |
| --- | --- | --- |
| 表单数据收集 | 支持 | 支持 |
| submit 校验 | 支持 | 支持 |
| bind 校验 | 支持，通过字段值变化监听 | 支持 |
| blur 校验 | 不完整 | 支持 |
| 错误态联动 | 不支持 | 支持 |
| pending 状态 | 不支持 | 支持 |

## 4. 组件架构

### 4.1 `uni-forms`

负责：

- 表单模型和初始值快照。
- 字段注册、注销和动态字段管理。
- 表单级规则注册。
- 全表校验和指定字段校验。
- 校验错误状态管理。
- `resetFields`、`clearValidate` 等公共方法。
- 向下提供表单上下文。

### 4.2 `uni-forms-item`

负责：

- `name` 路径规范化。
- 字段值读取和写入。
- 表单级规则与字段级规则合并。
- label 布局。
- 错误信息展示。
- 当前字段的校验状态。
- 字段注册和注销。
- 向子控件提供字段上下文。

### 4.3 表单控件

最低接入标准是标准 `v-model`：

```vue
<my-control v-model="formData.name" />
```

高级接入能力建议包括：

```ts
fieldContext.onFieldChange(value)
fieldContext.onFieldBlur(value)
fieldContext.clearValidate()
fieldContext.errorMessage
fieldContext.validateState
```

第三方控件不应强制依赖 `uni-forms`。只支持 `v-model` 时，可以完成数据收集和 submit 校验；需要 blur 校验、错误态或异步 pending 时，再使用字段上下文。

## 5. 公开 API 兼容范围

### 5.1 `uni-forms` Props

| 属性 | 处理方式 |
| --- | --- |
| `modelValue` | 新代码的标准模型入口，支持 `v-model` |
| `model` | 旧版兼容入口 |
| `value` | 旧版兼容入口，保留并标记废弃 |
| `rules` | DB Schema 风格规则 |
| `schema` | 建议新增，接收 Standard Schema；最终命名待确认 |
| `errShowType` | 保留 `undertext`、`toast`、`modal` |
| `validateTrigger` | 支持 `bind`、`blur`、`submit` |
| `labelPosition` | 支持 `left`、`top` |
| `labelWidth` | 支持 `String`、`Number` |
| `labelAlign` | 支持 `left`、`center`、`right` |
| `border` | 保留 |

同时传入 `model`、`modelValue`、`value` 时，应给出开发期警告，并固定优先级。为兼容旧版，暂按 `model > modelValue > value` 处理；新代码统一使用 `v-model`。

### 5.2 `uni-forms` Methods

| 方法 | 处理方式 |
| --- | --- |
| `setRules(rules)` | 保留，支持动态更新规则 |
| `setValue(name, value)` | 保留，兼容原生和第三方控件 |
| `validate(keepItem?, callback?)` | 保留 Promise 和 callback 两种调用方式 |
| `validateField(names?, callback?)` | 保留，支持字符串、数组和嵌套路径 |
| `clearValidate(names?)` | 保留，不传参数时清除全部错误 |
| `resetFields(names?)` | 实现并补齐旧文档承诺的能力 |
| `submit(keepItem?, callback?)` | 保留但标记废弃，内部转发到 `validate` |

兼容行为：

- Promise 调用时，校验成功返回表单数据，失败返回错误数组。
- callback 调用时，第一个参数为错误结果，第二个参数为表单数据。
- 使用 callback 时，`validate` 返回值保持旧版行为，不再额外返回 Promise。
- 错误对象至少兼容旧版的 `key`、`errorMessage` 字段。
- `submit` 继续触发旧的 `submit` 事件。

### 5.3 `uni-forms-item` Props

保留：

- `name: String | Array`
- `rules`
- `required`
- `label`
- `labelWidth`
- `labelAlign`
- `errorMessage`
- `label` 插槽
- 默认插槽

以下旧属性可以保留解析能力，但不再作为新设计重点：

- `leftIcon`
- `iconColor`
- `validateTrigger`
- `labelPosition`

字段级 `rules` 覆盖表单级相同字段规则。

## 6. 字段路径和模型规则

必须支持以下路径格式：

```text
user.name
user.address[0].name
user.address.0.name
['user', 'address', 0, 'name']
```

内部可以使用规范化路径作为 key，但对外错误信息和返回数据不能暴露内部编码名称。

需要特别保证以下值不会被错误转换为空值：

- `0`
- `false`
- `null`
- `''`
- `[]`

模型是数据真源。表单可以维护初始值快照和校验状态，但不应长期维护一份与外部模型不一致的可变副本。

## 7. 校验设计

内部统一抽象为 `ValidationAdapter`。

### 7.1 `LegacyRulesAdapter`

兼容现有 DB Schema 风格规则：

- `required`
- `range`
- `format`
- `pattern`
- `minimum`
- `maximum`
- `minLength`
- `maxLength`
- `validateExpr`
- `validateFunction`
- `label`
- `errorMessage`
- `trigger` / `validateTrigger`

### 7.2 `StandardSchemaAdapter`

接收 Standard Schema V1，不直接依赖 Valibot 私有类型。Valibot 作为推荐实现之一，其他兼容 Standard Schema 的库也可以接入。

建议允许 `rules` 和 `schema` 并存：

```vue
<uni-forms
  v-model="formData"
  :rules="legacyRules"
  :schema="formSchema"
>
  <uni-forms-item name="user.name" label="姓名">
    <uni-easyinput v-model="formData.user.name" />
  </uni-forms-item>
</uni-forms>
```

统一错误结构建议为：

```ts
{
  key: 'user.name',
  path: ['user', 'name'],
  errorMessage: '请输入姓名',
  source: 'legacy' | 'standard'
}
```

执行规则：

- `rules` 和 `schema` 都执行。
- 错误按字段路径和消息去重。
- bind/blur 只更新当前字段相关错误。
- submit/validate 校验整张表。
- 异步校验使用执行序号，过期结果不得覆盖新输入结果。
- Valibot transform 的输出第一版不要自动写回表单模型，避免改变旧版 `validate()` 语义。
- Standard Schema 的错误路径映射到对应的 `uni-forms-item name`。

### 7.3 DB Schema 与 Valibot 的边界

- DB Schema 继续负责数据库字段约束、入库安全和数据库层校验。
- Valibot/Standard Schema 负责页面表单、业务参数、云函数和云对象输入校验。
- 客户端和云函数可以共享纯校验模块，但服务端仍必须独立校验。
- 第一阶段不实现 DB Schema 与 Valibot 的双向自动转换。
- 在确认 Web、Android、iOS、Harmony、微信小程序运行时兼容前，不把 Valibot 设为硬依赖。

## 8. 校验触发时机

支持：

- `bind`：模型值变化时校验。
- `blur`：字段失焦时校验。
- `submit`：调用 `validate` 或 `submit` 时校验。

优先级固定为：

```text
规则 > uni-forms-item > uni-forms
```

没有规则或 schema 的字段，不应因为模型值变化而产生错误。

## 9. resetFields 语义

`resetFields` 在旧文档中存在，但当前旧源码并未完整实现，新版本应补齐。

建议规则：

- 首次模型和字段稳定后建立初始值快照。
- 动态注册字段时，记录该字段当前值作为初始值。
- 动态注销字段时，同时移除其校验状态和内部记录。
- `resetFields(names?)` 只重置已注册字段。
- 重置后清除对应校验错误。
- 没有使用 `v-model` 的外部控件，不能保证控件内部状态自动重置，需在文档中明确。
- 不使用简单 JSON 深拷贝作为唯一快照方案，避免丢失特殊类型。

## 10. ExternalClasses 和样式

X 版样式原则：组件根节点直接接受调用处的 `class/style`，内部节点通过 `externalClasses` 暴露。

### 10.1 `uni-forms`

| 部位 | 方案 |
| --- | --- |
| 组件根节点 | 直接支持 `class/style` |
| 内部原生 form 容器 | 第一版不新增 `form-class` |
| 表单布局 | 由根节点和子项 class/style 控制 |
| 校验状态 | 由组件状态和稳定内部类控制 |

### 10.2 `uni-forms-item`

建议 externalClasses：

| 部位 | externalClass |
| --- | --- |
| label 容器 | `label-wrap-class` |
| label 文本 | `label-class` |
| 必填标记 | `required-class` |
| 右侧内容容器 | `content-class` |
| 错误布局容器 | `error-wrap-class` |
| 错误文本 | `error-message-class` |

以下内容继续使用属性或内部状态控制，不通过 externalClasses 暴露：

- `labelWidth`
- `labelAlign`
- `labelPosition`
- 错误显隐
- 校验状态逻辑
- 字段注册状态
- 表单数据值

需要验证 externalClass 是否能够稳定控制：颜色、字号、字重、行高、间距和背景。

## 11. 迁移阶段

### 阶段一：行为基线

- 整理旧版 API 测试。
- 固定 Promise/callback 返回行为。
- 固定嵌套路径和动态字段行为。
- 固定 `0`、`false`、`null`、空数组等边界值。

### 阶段二：表单核心

- 实现 `uni-forms`。
- 实现 `uni-forms-item` 注册、注销和路径读写。
- 实现字段状态和错误状态。
- 实现 `LegacyRulesAdapter`。

### 阶段三：布局和样式

- 实现 label、内容区和错误区。
- 增加 externalClasses。
- 完成根节点 `class/style` 支持。
- 验证 Web、Android、iOS、Harmony、微信、支付宝平台行为。

### 阶段四：控件接入

- 接入 X 版 `uni-easyinput`。
- 接入 X 版 `uni-combox`。
- 验证原生 `input`、`textarea`、`picker`、`switch`。
- 验证只使用 `v-model` 的第三方控件。
- 验证注入字段上下文的第三方控件。

### 阶段五：Standard Schema

- 实现 `StandardSchemaAdapter`。
- 验证 Valibot 在各目标平台的运行时兼容性。
- 支持表单级 schema。
- 再评估字段级 schema 和异步业务校验 API。

### 阶段六：发布和收尾

- 接入 number-box、picker、checkbox、file-picker 等组件。
- 更新聚合包依赖。
- 更新 X 版 readme 和迁移文档。
- 将本文档中的稳定内容迁移到正式 API 文档。
- 删除本文档。

## 12. 验收清单

- [ ] 普通字符串字段。
- [ ] 数字 `0`。
- [ ] 布尔值 `false`。
- [ ] `null`、空字符串和空数组。
- [ ] `user.address[0].name` 等嵌套路径。
- [ ] 动态增加和删除 `uni-forms-item`。
- [ ] 字段规则覆盖表单规则。
- [ ] `bind`、`blur`、`submit` 三种触发方式。
- [ ] 规则、item、form 的触发优先级。
- [ ] 同步和异步校验。
- [ ] 异步旧结果不能覆盖新输入结果。
- [ ] `validate` Promise 和 callback 调用。
- [ ] `validateField`、`clearValidate`、`resetFields`。
- [ ] `setValue` 兼容调用。
- [ ] `uni-combox` 只使用 `v-model`。
- [ ] 第三方控件只使用 `v-model`。
- [ ] 第三方控件注入字段上下文。
- [ ] externalClasses 覆盖颜色、字号、字重、间距和背景。
- [ ] Web、Android、iOS、Harmony、微信、支付宝构建和运行。

## 13. 待最终确认的问题

以下内容在实现前需要冻结：

1. X 版组件目录和 package id 使用 `uni-forms` 还是 `uni-forms-x`。
2. Standard Schema 属性最终命名使用 `schema`、`validator` 还是其他名称。
3. 是否第一版就支持字段级 Standard Schema。
4. 初始值快照建立时机以及动态字段的 reset 语义。
5. 支付宝小程序是否纳入第一版正式支持矩阵。
6. `errShowType=toast/modal` 是否继续作为核心能力，还是仅作为兼容层保留。
7. 字段上下文使用字符串注入、Symbol 注入，还是同时提供公共 composable。

## 14. 实现原则

1. `v-model` 是最低跨端接入标准。
2. 字段上下文是高级能力，不是第三方控件的强制依赖。
3. `uni-forms` 不依赖原生 `<form>` 完成核心功能。
4. DB Schema 保持兼容。
5. Valibot 通过 Standard Schema 接入，不作为硬编码依赖。
6. 不做 DB Schema 和 Valibot 的自动双向转换。
7. 根节点使用 `class/style`，内部节点使用分类后的 externalClasses。
8. 先用行为测试冻结旧版契约，再开始迁移实现。
9. 兼容旧 API，但不复制旧版的数据丢失、深拷贝和异步竞态问题。
