# uni-forms 表单

适用于 uni-app x 的跨端表单模型、字段注册和校验组件。

## 当前状态

当前为迁移中的首个实现，优先覆盖旧版 `uni-forms` 的常用 API 和 DB Schema 风格规则。完整兼容性矩阵、Standard Schema/Valibot 接入和更多表单控件仍在完善。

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
```

`validate`、`validateField`、`setValue`、`setRules`、`clearValidate`、`resetFields` 和废弃兼容方法 `submit` 均在迁移实现中保留。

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
