# uni-data-checkbox 枚举类平铺型选择组件

可单选或多选。支持 datacom 规范，云端数据能力由 `uniCloud.datacomProps` 和 `uniCloud.useDatacom` 提供。

仅使用 `localdata` 时不需要关联 uniCloud 服务空间，组件不会初始化 datacom。使用 `collection` 等云端数据能力时，需要 HBuilderX 5.32 及以上，并为项目关联 uniCloud 服务空间。本组件包声明的最低 uni-app x 版本为 5.33。

`collection`、`field`、`where`、分页等 datacom 属性由 `uniCloud.datacomProps` 统一提供，具体参数跟随 uniCloud datacom API。

## 主题适配

组件默认样式支持浅色和暗黑模式。常规样式会读取宿主提供的 `--text-color`、`--secondary-text-color`、`--input-border-color`、`--divider-color`、`--active-background-color`、`--tips-color` 与 `--tips-background-color` 主题变量；暗黑模式下同时通过 `prefers-color-scheme` 为文字、边框、背景和选中态提供组件内置颜色，避免 App 端跨组件 CSS 变量继承差异导致回退到浅色值。

禁用态分别处理普通禁用、选中禁用和原生选择控件，不使用整项透明度覆盖所有内容；`min` 锁定的已选项会保留选中语义，同时使用弱化文字和背景表明当前不可取消。Tag 模式的默认、选中与禁用状态统一为无描边样式。

通过 `label-class`、`text-class`、`checkbox-class`、选中态 class、`icon-class` 和 `empty-text-class` 传入的 external class 拥有最终样式控制权；自定义颜色时应同时提供浅色与暗黑模式值。

## 示例页面路径

项目下 /pages/uni-ui/data-checkbox/data-checkbox.uvue 为组件使用示例页面。

## 属性和方法

### Attributes

|属性名         |类型        |可选值         |默认值           |说明                              |
|:-:          |:-:        |:-:          |:-:            |:-:                              |
|value/v-model     |Array/String/Number|-           |-             |默认值，multiple=true时为 Array类型，否则为 String或Number类型 |
|localdata       |Array       |-           |-             |本地渲染数据                          |
|mode          |String       |default/list/button/tag|default          |显示模式                            |
|multiple        |Boolean      |-           |false           |是否多选                            |
|min          |String/Number   |-           |-             |最小选择个数 ，multiple为true时生效              |
|max          |String/Number   |-           |-             |最大选择个数 ，multiple为true时生效              |
|label-class      |String       |            |              |                                |
|text-class       |String       |            |              |                                |
|checkbox-class     |String       |            |              |                                |
|label-selected-class  |String       |            |              |                                |
|text-selected-class  |String       |            |              |                                |
|checkbox-selected-class|String       |            |              |                                |
|icon          |String       |left/right       |left            |list 列表模式下 icon 显示的位置                |
|icon-class       |String       |            |              |icon是一个带border的view生成，可通过css控制大小和颜色     |
|emptyText       |String       |-           |暂无数据          |uniCloud没有数据时显示的文字。本地数据无效           |
|emptyText-class    |String       |-           |暂无数据          |uniCloud没有数据时显示的文字。本地数据无效           |
|map          |Object       |-           |{text:'text',value:'value'}|字段映射，将text/value映射到数据中的其他字段          |

### Events

@change 选中状态改变时触发事件

### Expose

|方法名|说明|
|:-:|:-:|
|loadData|加载 datacom 数据，对应 `datacom.easyGet`|
|refresh|重新加载当前 datacom 数据|
|clear|清空 datacom 数据及分页状态|

### TODO
