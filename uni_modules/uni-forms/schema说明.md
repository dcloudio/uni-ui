# schema 能做什么、不能做什么

`schema` 是接入第三方校验库的唯一属性。它通用的是一种结果形状，不是「任何库的原始对象都能直接放进来」。

组件不安装、不导入 Valibot、Zod 或其他库。它只调用传入对象上的 `~standard.validate`。这个方法来自 [Standard Schema](https://standardschema.dev/)。

判断一个对象能不能直接用：

```base
const canUseDirectly = schema != null && typeof schema['~standard']?.validate == 'function'
```

为 true 时写 `:schema="schema"`。为 false 时先按文末的补充方案包一层。页面上的表单写法不变，变的是创建这个对象的几行代码。

`validate` 需要返回下面两种结果之一：

```base
// 通过
{ value: 校验后的数据 }

// 未通过
{
  issues: [
    { message: '请输入姓名', path: ['name'] }
  ]
}
```

`path` 的每一段可以是字段名、数字下标，或 `{ key: 字段名 }`。组件用它对应 `uni-forms-item` 的 `name`。

## 可以做什么

用一个属性接入已经实现该接口的校验库。表单、字段和 `validate()` 的写法与使用哪个库无关。

| 库 | 可以直接传的版本 | 传什么 |
| --- | --- | --- |
| Valibot | 1.0 及以上 | `v.object(...)` |
| Zod | 3.24 及以上 | `z.object(...)` |
| ArkType | 2.0 及以上 | `type({ ... })` |
| Yup | 1.7 及以上 | `yup.object({ ... })` |
| Joi | 18 及以上 | `Joi.object({ ... })` |
| Effect Schema | 3.13 及以上 | 使用该库提供的 Standard Schema 适配结果 |

同一个库，版本不够时对象上没有这个方法，就不能直接传。

可以同时写 `rules` 和 `schema`。整表 `validate()` 先跑每个字段的 `rules`，没有被错误提示方式打断时，再跑一次 `schema`。`validateField` 也是先跑指定字段的 `rules`，再从这一次 schema 结果里取出这些字段的错误。同一个字段、同一句错误只保留一条。某个字段的 `rules` 已经失败时，schema 对这个字段的结果不再覆盖它。

错误路径和表单项这样对应：

| schema 里的位置 | 表单项 name |
| --- | --- |
| `name` | `name` |
| `profile.nickname` | `profile.nickname` |
| `users[0].name` | `users[0].name` 或 `users.0.name` |

`err-show-type="undertext"` 时，对得上的错误显示在控件下面。`toast` 和 `modal` 只提示第一条。没有对应表单项、或 `path` 为空的错误，仍出现在 `validate()` 的失败数组里，只是输入框下面没有位置显示。

失焦并且该字段会校验时，会跑一次 schema。当前字段显示自己的 schema 错误；同一次结果里其它字段的 schema 错误也会写到对应项上。当前字段没有 schema 错误时，不会清掉其它字段已经显示的规则错误。值变化触发的 `bind` 不跑 schema。同一份模型和同一个 schema 会复用这一次结果，不会为每个字段再执行一遍。

业务项目自己安装校验库。组件包里不带这些库。示例页用 Valibot，只是因为它自带该接口。

```base
<script setup lang="ts">
import * as v from 'valibot'

const formRef = ref<any>(null)
const formData = ref({
 name: '',
 age: 0
})
const schema = v.object({
 name: v.pipe(v.string(), v.minLength(2, '至少两个字')),
 age: v.pipe(v.number(), v.minValue(18, '不能小于 18'))
})

function submit() {
 formRef.value.validate().then((data : object) => {
  console.log(data)
 }).catch((errors : any[]) => {
  console.log(errors[0].errorMessage)
 })
}
</script>

<template>
 <uni-forms ref="formRef" v-model="formData" :schema="schema" label-width="80">
  <uni-forms-item name="name" label="姓名" required>
   <uni-easyinput v-model="formData.name" />
  </uni-forms-item>
  <uni-forms-item name="age" label="年龄" required>
   <uni-easyinput v-model="formData.age" />
  </uni-forms-item>
 </uni-forms>
</template>
```

Zod 只换创建对象的写法，表单仍然是 `:schema="schema"`：

```base
import * as z from 'zod'

const schema = z.object({
 name: z.string().min(2, '至少两个字'),
 age: z.number().min(18, '不能小于 18')
})
```

字段名要和 `uni-forms-item` 的 `name` 一致。

## 不能做什么

不能把所有校验库的原始对象都直接交给 `schema`，由组件自动认出它是哪一家。

不能再增加 `yup`、`joi`、`zod`、`ajv` 这类按库拆开的属性。

不能把 `rules` 对象传给 `schema`，也不能把 Valibot、Zod 等对象传给 `rules`。两边的字段含义不同。

不能指望组件读取校验库自己的 `parse`、`safeParse`、`validate`、`errors`。对象上没有 `~standard.validate` 时，这次 `schema` 等于没有规则，不会报「库不支持」。

不能在失败时把转换结果写回表单。只有整表 `validate()` 成功，并且 schema 返回了 `value`，输入框和成功结果才会改成这份值。失焦和 `validateField` 不写回。

`validateField('name')` 会跑这个字段的 `rules`，再带上 schema 里属于这个字段的错误。Standard Schema 不能只校验一个字段，所以会执行整份 schema，但只把对得上的错误算进这次结果。值变化触发的 `bind` 校验不跑 schema。

不要在原来的 schema 对象上改内部规则后继续用它。表单数据如果还是旧的，组件会沿用上一次结果。改规则时换成新对象：

```base
schema.value = v.object({
 name: v.pipe(v.string(), v.minLength(4, '至少四个字'))
})
```

失败时不要只抛异常。异常会被收成一条没有字段路径的错误，输入框下面对不上具体一项。

组件不内置任何第三方校验库，也不会随组件把 Valibot 打进业务包。

## 为什么不能做

各库对外的方法名和失败形态不一样。Zod 用 `safeParse` 返回 `{ success, error }`，旧版 Yup 的 `validate()` 失败时抛错，Joi 返回 `{ error, value }`，AJV 返回布尔值并把错误放在 `errors` 上，class-validator 校验的是类实例。这些对象上没有同一个可识别的入口。

组件如果按方法名去猜，会把无关对象当成某种库，也会在库升级后悄悄调用错方法。所以只认一种已经约定好的入口：`~standard.validate`，以及失败时的 `issues`。

按库拆属性会把组件绑到那个库的版本和错误格式上。每增加一个库就要跟着它改，通用性更差。一个 `schema` 把「谁来校验」留在业务项目里，组件只消费统一结果。

`rules` 服务的是旧版 uni-forms 和 uniCloud DB Schema，一条规则只表达一种条件，例如 `required`、`minLength`、`format`。它和 Standard Schema 不是同一套字段，混传无法自动翻译。

转换值只在整表 `validate()` 成功时写回。失败时输入框仍是用户刚填的内容，避免把没通过的结果写进去。失焦和 `validateField` 也不写回，避免用户还在修改时输入框被换成转换后的值。

服务端不能只信任这次页面校验。客户端 schema 可以被绕过，提交后服务端仍要再校验一次。

## 补充方案

按对象上有没有 `~standard.validate` 选择一种。

### 库已经实现该接口

直接传入。Valibot、Zod 3.24、ArkType 2、Yup 1.7、Joi 18 用各自的 API 创建对象后，都写 `:schema="schema"`。

### 库没有该接口

在页面或项目的一个函数里包一层，再交给 `schema`。AJV、class-validator、TypeBox，以及上表中更早的版本，走这条。组件仍然只有 `schema` 这一个入口。

自己的判断也可以包成同样的形状，`validate` 可以是异步函数：

```base
const schema = {
 '~standard': {
  version: 1,
  vendor: 'my-rules',
  validate: (value : any) => {
   const issues : any[] = []
   if (value == null || value.name == null || String(value.name).length < 2) {
    issues.push({ message: '至少两个字', path: ['name'] })
   }
   if (issues.length > 0) {
    return { issues }
   }
   return { value }
  }
 }
}
```

包 Yup 1.7 以前的对象时，把抛出的错误收成 `issues`，不要让异常直接冒出去：

```base
function fromLegacyYup(yupSchema : any) {
 return {
  '~standard': {
   version: 1,
   vendor: 'yup',
   async validate(value : any) {
    try {
     const next = await yupSchema.validate(value, { abortEarly: false })
     return { value: next }
    } catch (error) {
     const caught = error as any
     const list = caught != null && caught.inner != null && caught.inner.length > 0 ? caught.inner : [caught]
     const issues = list.map((item : any) => {
      const path = item != null && item.path != null ? String(item.path).split('.') : []
      const message = item != null && item.message != null ? String(item.message) : '验证错误'
      return { message, path }
     })
     return { issues }
    }
   }
  }
 }
}
```

```base
<uni-forms v-model="formData" :schema="fromLegacyYup(yupSchema)" />
```

AJV 同理：用它的 `validate` 得到布尔值，再把 `errors` 里的 `instancePath` 和 `message` 收成 `issues`。

### 不需要第三方库

使用 `rules`。必填、长度、格式、枚举、正则和自定义函数写在规则数组里。一条规则对象只做一种检查。写法和字段说明见 `readme.md` 的「校验规则」。

### 需要校验库转换后的值

整表 `validate()` 成功后，返回值和 `v-model` 已经是 schema 的 `value`。不需要再调用一次 `parse`。失败、失焦和 `validateField` 不会改输入。

服务端使用同一份规则再校验一次。
