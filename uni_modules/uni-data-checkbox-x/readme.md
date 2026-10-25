# uni-data-checkbox 枚举类平铺型选择组件

可单选或多选。支持datacom规范。

## 示例页面路径
项目下 /pages/uni-ui/data-checkbox/data-checkbox.uvue 为组件使用示例页面。

## 属性和方法

### Attributes

|属性名									|类型								|可选值									|默认值											|说明																														|
|:-:										|:-:								|:-:										|:-:												|:-:																														|
|value/v-model					|Array/String/Number|-											|-													|默认值，multiple=true时为 Array类型，否则为 String或Number类型	|
|localdata							|Array							|-											|-													|本地渲染数据																										|
|mode										|String							|default/list/button/tag|default										|显示模式																												|
|multiple								|Boolean						|-											|false											|是否多选																												|
|min										|String/Number			|-											|-													|最小选择个数 ，multiple为true时生效														|
|max										|String/Number			|-											|-													|最大选择个数 ，multiple为true时生效														|
|label-class						|String							|												|														|																																|
|text-class							|String							|												|														|																																|
|checkbox-class					|String							|												|														|																																|
|label-selected-class		|String							|												|														|																																|
|text-selected-class		|String							|												|														|																																|
|checkbox-selected-class|String							|												|														|																																|
|icon										|String							|left/right							|left												|list 列表模式下 icon 显示的位置																|
|icon-class							|String							|												|														|icon是一个带border的view生成，可通过css控制大小和颜色					|
|emptyText							|String							|-											|暂无数据										|uniCloud没有数据时显示的文字。本地数据无效											|
|emptyText-class				|String							|-											|暂无数据										|uniCloud没有数据时显示的文字。本地数据无效											|
|map										|Object							|-											|{text:'text',value:'value'}|字段映射，将text/value映射到数据中的其他字段										|

### Events
@change	选中状态改变时触发事件

### Expose


### TODO
暗黑适配有瑕疵
样式计算需精简
