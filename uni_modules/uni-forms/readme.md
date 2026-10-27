# uni-forms 表单

`uni-forms` 用来收集一页里的表单数据，并按规则校验。它和 `uni-forms-item` 一起用：表单管整份数据，表单项管一个字段的标签、输入位置和错误文字。输入框、选择器本身仍然用自己的 `v-model`。

## 基本用法

准备一份数据和一份规则，用 `v-model` 交给 `uni-forms`。每个 `uni-forms-item` 的 `name` 对上数据里的字段。放进表单项里的控件，再 `v-model` 到同一个字段。

```base
<template>
 <uni-forms ref="formRef" v-model="formData" :rules="rules" label-width="80">
  <uni-forms-item name="name" label="姓名" required>
   <uni-easyinput v-model="formData.name" placeholder="请输入姓名" />
  </uni-forms-item>
  <uni-forms-item name="email" label="邮箱" required>
   <uni-easyinput v-model="formData.email" placeholder="请输入邮箱" />
  </uni-forms-item>
  <button @click="submit">提交</button>
 </uni-forms>
</template>

<script setup lang="ts">
const formRef = ref<any>(null)

const formData = ref({
 name: '',
 email: ''
})

const rules = {
 name: {
  label: '姓名',
  rules: [
   { required: true, errorMessage: '请输入姓名' },
   { minLength: 2, maxLength: 20, errorMessage: '{label}长度为 {minLength} 到 {maxLength} 个字符' }
  ]
 },
 email: {
  label: '邮箱',
  rules: [
   { required: true, errorMessage: '请输入邮箱' },
   { format: 'email', errorMessage: '邮箱格式不正确' }
  ]
 }
}

function submit() {
 formRef.value.validate().then((data : object) => {
  console.log('通过', data)
 }).catch((errors : any) => {
  console.log('未通过', errors)
 })
}
</script>
```

`required` 只负责画出红色星号，不会代替校验。必填还是要在规则里写 `{ required: true }`。

## 表单数据

`v-model` 绑定的对象就是表单数据。表单项不另存一份输入值。

| 写法 | 读到的值 |
| --- | --- |
| `name="name"` | `formData.name` |
| `name="profile.nickname"` | `formData.profile.nickname` |
| `name="users[0].name"` | `formData.users[0].name`，也可以写成 `users.0.name` |
| `:name="['users', 0, 'name']"` | 同上，用数组表示路径 |

嵌套对象、数组里的字段都可以校验。`name` 和规则对象的键使用同一条路径，例如规则键也写 `'profile.nickname'`。

旧页面如果还在传 `model` 或 `value`，仍然可以。新页面只写 `v-model`。同一个表单不要同时传 `model`、`v-model` 和 `value`。

`0`、`false`、空字符串、空数组都会按原值保留，不会被收成“没填”。

## 标签布局

移动端默认标签在左、输入在右。写在 `uni-forms` 上的 `label-width` 是每一行标签的统一宽度，输入框的左边缘就会对齐。某一项文字更长时，给那一项单独写 `label-width`，只覆盖这一项。

宽度写数字时单位是 px，例如 `80` 或 `"80"` 都是 80px。也可以写 `"30%"` 这样的字符串。没写 `label-width` 时，标签按文字本身的宽度排列，组件不写宽度。需要每一行输入框的左边缘对齐时，在 `uni-forms` 或单独一项上写 `label-width`。写了宽度之后，超出的标签在这一列里换行，输入框仍然从同一条竖线开始。

```base
<uni-forms v-model="formData" label-width="88" label-align="left" border>
 <uni-forms-item name="name" label="姓名" required>
  <uni-easyinput v-model="formData.name" placeholder="请输入姓名" />
 </uni-forms-item>
 <uni-forms-item name="company" label="公司名称" label-width="120">
  <uni-easyinput v-model="formData.company" placeholder="这一项标签更宽" />
 </uni-forms-item>
</uni-forms>
```

`label-align` 控制文字在标签宽度里靠左、居中或靠右，不改变标签列的宽度。没写宽度时，对齐看不出来。

`show-arrow` 默认 `false`。设为 `true` 时，左侧这一行的末尾显示向右箭头。标签在上方时不显示。

`description` 写在标签下面，字号 12px，颜色 `#999999`，组件不给它设宽度。标签在左时，说明和标签同一列，这一列与右侧控件垂直居中。标签在上时，说明排在标签和控件之间。`description-class` 用来改说明的颜色、字号和间距。

`label-position="top"` 把标签放到输入框上面，标签占满整行，不再使用 `label-width`。适合标签很长、需要单独占一行的字段。可以写在整个表单上，也可以只写在某一个 `uni-forms-item` 上。写在 `uni-forms-item` 上的 `class`、`style` 作用在整一项上，边框会画在控件下面。输入框自己的样式仍写在控件上。

`border` 为 true 时，字段下方显示分隔线。

表单外层的背景、内边距、圆角写在 `uni-forms` 的 `class` 或 `style` 上。

## uni-forms 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| v-model | Object | - | 表单数据 |
| rules | Object | - | 整张表的校验规则，见下方「校验规则」 |
| schema | Object | - | 可选。传入带 `~standard.validate` 的校验对象，例如 Valibot 生成的 schema |
| validate-trigger | String | submit | 什么时候校验。`bind` 值变化时，`blur` 失焦时，`submit` 调用 `validate` 时 |
| err-show-type | String | toast | 错误怎么提示。`toast` 弹出第一个错误，并给出错项加红框。`modal` 用弹窗显示第一个错误。`undertext` 只在控件下面显示文字，不加红框 |
| label-position | String | left | `left` 标签在左，`top` 标签在上 |
| label-width | String / Number | - | 左侧标签列宽度。数字单位是 px。不写则按文字宽度。只影响左侧布局 |
| label-align | String | left | 标签文字对齐：`left`、`center`、`right` |
| border | Boolean | false | 是否显示字段分隔线 |

## uni-forms 事件

| 事件 | 说明 |
| --- | --- |
| @validate | 校验结果变化时触发。通过时参数是 `null`，未通过时是错误对象或错误数组。整表 `validate`、`validateField` 和 `submit` 各触发一次汇总结果。值变化和失焦仍按字段触发 |

```base
<uni-forms v-model="formData" :rules="rules" @validate="onValidate">
</uni-forms>
```

```base
function onValidate(result : any) {
 if (result == null) {
  return
 }
 const list = Array.isArray(result) ? result : [result]
 console.log(list[0].errorMessage)
}
```

## uni-forms 方法

通过 `ref` 调用。

| 方法 | 说明 |
| --- | --- |
| validate(keepItem?, callback?) | 校验整张表 |
| validateField(names?, callback?) | 校验指定字段的 `rules`，并带上 schema 里属于这些字段的错误。`names` 可以是字符串或数组。不把 schema 的转换值写回 |
| clearValidate(names?) | 清掉错误提示。不传参数则清掉全部 |
| resetFields(names?) | 把字段恢复成页面打开时的值，并清掉错误 |
| reset(names?) | 和 `resetFields` 相同 |
| setRules(rules) | 按字段合并规则，同名字段用新的。传入 `null` 去掉这层覆盖，回到 `rules` 属性 |
| setValue(name, value) | 写入一个字段并立刻校验。自定义控件一般直接 `v-model`，不必调用它 |
| submit() | 旧方法，请改用 `validate` |

### validate

不传回调时返回 Promise。通过时得到当前已注册字段组成的对象，未通过时得到错误数组。错误里看 `key` 和 `errorMessage`。

有 `schema` 且整表校验通过时，如果 schema 返回了转换后的 `value`，输入框和这次返回的数据都会改成这份值。例如去掉首尾空格、把数字字符串变成数字。没有 `schema`，或 schema 没有给出新值时，返回的仍是当前输入。失败时不改输入。失焦和 `validateField` 不写回转换值。

```base
formRef.value.validate().then((data : object) => {
 console.log(data)
}).catch((errors : any[]) => {
 console.log(errors[0].key, errors[0].errorMessage)
})
```

也可以用回调。第一个参数是错误，通过时为 `null`；第二个参数是数据。用了回调就不再走 Promise。

```base
formRef.value.validate((errors : any, data : object) => {
 if (errors == null) {
  console.log('通过', data)
 }
})
```

返回的数据只包含写了 `uni-forms-item` 的字段。数据里还有没放进表单项的字段、也要一起提交时，把字段名放进第一个参数：

```base
formRef.value.validate(['id'])
```

连续点击校验时，被新一次校验取消的那次会失败。这次失败不是表单填错，不要把它当成提交成功。

### validateField、clearValidate、resetFields

```base
formRef.value.validateField('email')
formRef.value.validateField(['name', 'email'])

formRef.value.clearValidate()
formRef.value.clearValidate('email')

formRef.value.resetFields()
formRef.value.resetFields(['email'])
```

`resetFields` 恢复的是表单挂载时的值。之后才写进数据里的内容会被清掉。

### setRules

适合规则要等接口返回再确定，或者规则里带函数、需要在小程序里重新绑定的情况。

```base
formRef.value.setRules({
 name: {
  label: '姓名',
  rules: [{ required: true, errorMessage: '请输入姓名' }]
 }
})
```

## uni-forms-item 属性

写在表单项上的 `label-width`、`label-align`、`label-position`、`validate-trigger` 只影响这一项，并盖过表单上的同名设置。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| name | String / Array | - | 字段路径。要参与校验和提交结果时必填 |
| rules | Array | - | 这一项自己的规则数组。写了之后，规则列表用这一项的，不再使用表单 `rules` 里的同名规则。表单规则组上的 `label` 仍然保留 |
| required | Boolean | false | 是否显示红色星号。不影响校验 |
| label | String | - | 标签文字 |
| description | String | - | 标签下方的说明。字号更小、颜色更浅，不设宽度 |
| show-arrow | Boolean | false | 为 true 时，左侧布局的行尾显示向右箭头 |
| label-width | String / Number | 跟随表单 | 这一项的标签宽度。这一项和表单都没写时，不设宽度 |
| label-align | String | 跟随表单 | `left`、`center`、`right` |
| label-position | String | 跟随表单 | `left` 或 `top` |
| validate-trigger | String | 跟随表单 | `bind`、`blur`、`submit` |
| error-message | String / Boolean | - | 非空字符串时，用这段文字代替校验错误。传 `false` 时不显示错误文字 |
| label-class | String | - | 标签文字的样式类 |
| description-class | String | - | 说明文字的样式类 |
| required-class | String | - | 星号的样式类 |
| content-class | String | - | 左侧布局里，输入区域那一列的样式类。标签在上时没有这一列 |
| error-message-class | String | - | 错误文字的样式类 |
| error-class | String | - | toast 失败时红框的样式类。只在红框出现时生效，可改边框、圆角和底色 |

`rules` 在表单项上是数组，不是包一层 `label` 的对象：

```base
<uni-forms-item
 name="age"
 label="年龄"
 required
 :rules="[{ required: true, errorMessage: '请输入年龄' }, { format: 'int', errorMessage: '请输入整数' }]"
>
 <uni-easyinput v-model="formData.age" />
</uni-forms-item>
```

## uni-forms-item 方法

拿到表单项的 `ref` 后可以调用。

| 方法 | 说明 |
| --- | --- |
| validate() | 校验这一项 |
| clearValidate() | 清掉这一项的错误 |
| setValue(value) | 写入这一项的值 |
| setRules(rules) | 换成这一项自己的规则数组。传入 `null` 回到属性上的 `rules` |
| onFieldChange(value) | 控件值变化时通知表单。自定义控件需要即时校验时调用 |
| onFieldBlur(value) | 控件失焦时通知表单 |

## 插槽

| 插槽 | 说明 |
| --- | --- |
| 默认插槽 | 放输入框、选择器等控件 |
| label | 自己画标签。使用后，组件不再绘制 `label` 和星号 |

```base
<uni-forms-item name="name" required>
 <template #label>
  <text>联系人</text>
 </template>
 <uni-easyinput v-model="formData.name" />
</uni-forms-item>
```

## 校验规则

`rules` 是一个对象。键是字段路径，值和 `uni-forms-item` 的 `name` 相同。值里面写中文名和规则数组。

```base
const rules = {
 name: {
  label: '姓名',
  validateTrigger: 'blur',
  rules: [
   { required: true, errorMessage: '请输入{label}' },
   { minLength: 2, maxLength: 20, errorMessage: '{label}长度为 {minLength} 到 {maxLength} 个字符' }
  ]
 }
}
```

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| rules | Array | 这一字段的规则列表 |
| label | String | 字段中文名。错误文案里的 `{label}` 会换成它。不写时先用表单项的 `label`，再没有才用字段路径 |
| validateTrigger | String | 这一组规则的校验时机：`bind`、`blur`、`submit` |
| trigger | String | 和 `validateTrigger` 相同，写一个即可 |

一条规则对象只做一种检查。又要必填、又要限制格式时，写成数组里的两个对象。写在同一个对象里时，只会按下面的顺序命中一种：`required`、`format`、`arrayType`、`range`、数值范围、长度、`pattern`、自定义函数。

`errorMessage` 里可以用花括号带上规则里的值，例如 `{label}`、`{minLength}`、`{maxLength}`、`{minimum}`、`{maximum}`。

### 规则属性

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| required | Boolean | 不能为空。空字符串、`null`、空数组都算空 |
| format | String | 类型或格式，见下表 |
| arrayType | String | 数组里每个元素的格式，取值和 `format` 相同 |
| range | Array | 值必须是数组中的一个 |
| pattern | String / RegExp | 正则。小程序里请写字符串，例如 `'^1[3-9]\\d{9}$'` |
| minimum | Number | 不能小于这个数 |
| maximum | Number | 不能大于这个数 |
| exclusiveMinimum | Boolean | 为 true 时，不能等于 `minimum` |
| exclusiveMaximum | Boolean | 为 true 时，不能等于 `maximum` |
| minLength | Number | 最短长度 |
| maxLength | Number | 最长长度 |
| errorMessage | String | 失败时的提示。不写则使用默认文案 |
| validateTrigger | String | 只影响这一条规则的时机 |
| trigger | String | 和 `validateTrigger` 相同 |
| validateFunction | Function | 自定义校验 |
| validateExpr | Function | 自定义校验。只有返回 `false` 才算失败，文案用 `errorMessage` |

### format

| 值 | 含义 |
| --- | --- |
| string | 字符串 |
| number | 数字。`double`、`long` 也按数字检查 |
| int | 整数。也可以写 `integer` |
| boolean | 布尔值。也可以写 `bool`。`'true'`、`1`、`'1'` 写成 `true`；`'false'`、`0`、`'0'`、空字符串和 `null` 写成 `false`。其它字符串保留原样 |
| array | 数组 |
| object | 对象 |
| email | 邮箱 |
| url | 网址 |
| idcard | 身份证号 |
| timestamp | 时间戳 |
| date | Date 对象 |

```base
{ format: 'int', minimum: 18, maximum: 120, errorMessage: '年龄不正确' }
```

上面这句不会同时检查整数和范围。要拆开：

```base
rules: [
 { format: 'int', errorMessage: '请输入整数' },
 { minimum: 18, maximum: 120, errorMessage: '年龄需要在 18 到 120 之间' }
]
```

枚举：

```base
{ range: ['editor', 'admin'], errorMessage: '请选择角色' }
```

数组元素：

```base
{ format: 'array', errorMessage: '请选择标签' }
{ arrayType: 'string', errorMessage: '标签格式不正确' }
```

## 自定义校验

`validateFunction` 收到四个参数：当前规则、当前值、整份表单数据、回调。

校验通过时返回 `true`，或者调用 `callback()`。失败时返回 `false`、返回一段错误文字，或者调用 `callback('错误原因')`。也可以写成 `async` 函数。

```base
const rules = {
 confirmPassword: {
  label: '确认密码',
  rules: [{
   validateFunction: (rule : any, value : any, data : any, callback : any) => {
    if (value != data.password) {
     callback('两次密码不一致')
     return false
    }
    return true
   }
  }]
 }
}
```

函数可以写在 `rules` 对象里。微信小程序会丢掉对象中的函数，这种规则请在页面就绪后用 `setRules` 再绑一次。

`validateExpr` 适合只回答对或错的判断。返回 `false` 失败，提示使用同一条规则上的 `errorMessage`。

## 什么时候校验

三种时机：

| 值 | 时机 |
| --- | --- |
| bind | 值一变就校验 |
| blur | 控件失焦时校验。控件需要把失焦通知给表单项，`uni-easyinput` 已经接好 |
| submit | 调用 `validate` 或 `validateField` 时校验 |

没写时机时，用表单的 `validate-trigger`，默认 `submit`。

优先级是：某一条规则上的时机 > `uni-forms-item` 上的时机 > `uni-forms` 上的时机。

## 错误显示在哪

默认 `err-show-type="toast"`。校验失败时弹出第一个错误，字段下面不写文案，出错的 `uni-forms-item` 显示红框。多项都失败时，每一项都会框出来，弹窗仍只有第一条。`modal` 只弹第一个错误，不加红框。`undertext` 把错误文字写在控件下面，也不加红框。左侧布局设了 `label-width` 时，这段文字在控件下方；没设宽度时横跨整行。

某一项想临时指定文案时，给 `uni-forms-item` 写 `error-message`。

## 样式

标签在上方时字号是 14px。标签在左侧时，组件不设置字号，沿用文本默认字号，左侧的必填星号同样不写字号。说明文字是 12px，颜色 `#999999`。星号和错误文字的颜色由组件提供。卡片背景、输入框边框写在页面或控件上。

```base
<uni-forms class="form-card" v-model="formData" label-width="80">
 <uni-forms-item
  name="name"
  label="姓名"
  required
  label-class="name-label"
  required-class="name-required"
  content-class="name-content"
  error-message-class="name-error"
 >
  <uni-easyinput v-model="formData.name" />
 </uni-forms-item>
</uni-forms>
```

```base
.form-card {
 padding: 12px;
 background-color: #ffffff;
}

.name-label {
 font-weight: bold;
 color: #333333;
}

.name-error {
 font-size: 12px;
 color: #dd524d;
}
```

`content-class` 只在标签位于左侧时生效，用来调整输入区域那一列，例如补一点左间距。

## 放入自己的控件

控件只要支持 `v-model`，放进 `uni-forms-item` 就能参与收集数据和提交校验。原生 `input`、`textarea`、`switch`、`picker` 以及 `uni-easyinput`、`uni-combox` 都是这种接法。

还要失焦就校验，或者控件自己跟着变红，就在控件里取表单项：

```base
const formItem = inject<any>('uniFormItem', null)

function onInput(value : string) {
 formItem?.onFieldChange(value)
}

function onBlur(value : string) {
 formItem?.onFieldBlur(value)
}
```

没有包在表单项里时，`formItem` 是 `null`，调用前要判断。错误文字在 `formItem.errorMessage` 上。

## 使用 schema

除了 `rules`，还可以传 `schema`。对象上有 `~standard.validate` 就直接传入；没有的库先包一层。能做、不能做、原因和补法见 [schema说明.md](./schema说明.md)。校验库由业务项目自己安装。

```base
<script setup lang="ts">
import * as v from 'valibot'

const formData = ref({ name: '' })
const schema = v.object({
 name: v.pipe(v.string(), v.minLength(2, '至少两个字'))
})
</script>

<template>
 <uni-forms v-model="formData" :schema="schema">
  <uni-forms-item name="name" label="姓名" required>
   <uni-easyinput v-model="formData.name" />
  </uni-forms-item>
 </uni-forms>
</template>
```

`rules` 和 `schema` 可以同时使用。整表 `validate` 会先跑 `rules`，再跑 `schema`。`validateField` 同样先跑指定字段的 `rules`；这些字段的规则通过后，带上 schema 里属于它们的错误。值变化触发的 `bind` 不跑 schema。

整表 `validate` 成功时，schema 返回的转换值会写回已注册字段，并作为本次的成功数据。失焦和 `validateField` 不写回。提交到服务端后，服务端仍要自己校验。

同一个 `name` 不要注册两项。整表校验只保留后注册的那一项。

更换 schema 时换成一个新对象。不要改原来那个对象里的规则再继续用。

## 字段名

不要用 `__proto__`、`prototype`、`constructor` 做字段名或规则键，这三个名字会被忽略。
