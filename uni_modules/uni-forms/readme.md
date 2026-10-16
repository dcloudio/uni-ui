# uni-forms 表单

适用于 uni-app x 的跨端表单模型、字段注册和校验组件。

## 当前状态

当前版本以旧版 `validate.js` 为 DB Schema 兼容基线，保留旧版规则语义和公开属性；字段注册、异步调度、快照 reset 和 Standard Schema 适配属于 X 版外层能力。完整平台兼容性矩阵仍在完善。

迁移期间的设计基线见 [uni-forms-migration.md](./uni-forms-migration.md)，该文件在正式文档完善后删除。

## 基本用法

```vue
<template>
  <uni-forms v-model="formData" :rules="rules" ref="form">
    <uni-forms-item name="name" label="姓名" required>
      <uni-easyinput v-model="formData.name" placeholder="请输入姓名" />
    </uni-forms-item>
    <uni-forms-item name="city" label="城市">
      <uni-combox v-model="formData.city" :options="cities" placeholder="请选择城市" />
    </uni-forms-item>
  </uni-forms>
</template>
```

## 规则

```ts
const rules = {
  name: {
    label: '姓名',
    rules: [
      { required: true, errorMessage: '请输入姓名' },
      { minLength: 2, maxLength: 20, errorMessage: '姓名长度不正确' }
    ]
  }
}
```

## 方法

```ts
const form = ref()

form.value.validate().then((data) => {
  // 校验成功
}).catch((errors) => {
  // 校验失败
})

form.value.clearValidate()
form.value.resetFields()
// 新代码也可以使用 reset，resetFields 保留用于向下兼容
form.value.reset()
```

`validate`、`validateField`、`setValue`、`setRules`、`clearValidate`、`resetFields`、`reset` 和废弃兼容方法 `submit` 均在迁移实现中保留。

当同一表单的异步校验被新一轮校验取消时，Promise 会以 `{ stale: true, cancelled: true }` 拒绝；callback 不会收到过期结果。

全表 `validate`/`submit` 的返回数据包含已注册 `uni-forms-item` 字段；需要把未注册字段带回提交结果时，使用旧版兼容参数 `keepItem`。

`resetFields`/`reset` 会恢复表单模型快照并清除字段错误；只通过 `v-model` 以外方式维护内部状态的第三方控件，还需要在控件自身响应模型变化后同步内部显示状态。`errShowType` 使用 `toast` 或 `modal` 时保持旧版只提示首个错误的行为，`undertext` 才显示字段下方错误文本。

`validateField` 保持旧版的目标字段规则校验范围，不会为了校验一个字段重复执行整张 Standard Schema；表单级 `schema` 会在整表 `validate`/`submit` 时统一执行，字段的 bind/blur 校验仍会按当前模型读取 schema 结果。

Standard Schema 结果按 schema 对象和模型版本缓存；替换 schema 或通过表单/字段更新模型会自动失效缓存。不要在同一个 schema 对象内部就地改写规则后继续复用它。

为避免原型污染，`__proto__`、`prototype`、`constructor` 不能作为表单路径或规则键使用；这些保留键会被安全忽略，普通业务字段请使用其他名称。

完整的 Valibot 引入、嵌套对象、数组、联合类型、跨字段校验、异步 `checkAsync`、`safeParse`、`parse`、`safeParseAsync` 和 transform 示例见项目页 `pages/uni-ui/forms/valibot.uvue`。示例页默认引用同目录的 `valibot-local.mjs`，不要求示例工程先通过 `package.json` 安装依赖；业务项目推荐执行 `npm install valibot`，再把导入路径改为 `valibot`。Valibot 不作为 `uni-forms` 插件的强制依赖。

## 校验器和 Valibot

DB Schema 风格规则由包内的原版 `validate.js` 执行，不能用另一套规则实现替换。原校验器一个规则对象只选择一种内置规则类型；需要同时设置 `required`、`format`、`minimum` 等条件时，请拆分为多个规则对象。`validateExpr` 只有返回 `false` 才会失败，错误文本使用 `errorMessage`。`uni-forms` 不直接依赖 Valibot，也不调用 Valibot 私有 API；`schema` 属性只接受 Standard Schema 兼容对象。应用可以自行引入 Valibot，并把暴露 `~standard.validate` 的 schema 传给 `uni-forms`。Valibot 的 transform 结果不会自动写回表单模型，服务端仍需独立校验。

## 扩展控件接入

第三方控件只要支持标准 `v-model`，放在 `uni-forms-item` 内即可参与数据收集和 submit 校验。需要 blur 校验或错误态联动时，可以在控件中注入 `uniFormItem`：

```ts
type UniFormItemContext = {
  errorMessage: any
  onFieldChange: (value?: any) => Promise<any>
  onFieldBlur: (value?: any) => Promise<any>
}

const formItem = inject<UniFormItemContext | null>('uniFormItem', null)
```

控件应在值变化时调用 `onFieldChange(value)`，失焦时调用 `onFieldBlur(value)`，并使用 `errorMessage.value` 联动自身错误态。没有表单上下文时，这些调用必须安全地跳过。

`uni-forms-item` 提供 `label-wrap-class`、`label-class`、`required-class`、`content-class`、`error-wrap-class` 和 `error-message-class`，用于覆盖内部布局样式；表单和表单项根节点直接使用调用处的 `class/style`。

标签文本会在标签容器的可用宽度内自动换行，必填标记不会挤压或覆盖标签文字。水平布局继续保留默认 `70px` 标签列；标签较长时可通过 `label-width` 或 `uni-forms-item` 的 `labelWidth` 设置更宽的标签列，顶部布局会自动使用整行宽度。
