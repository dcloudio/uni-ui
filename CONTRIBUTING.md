# 插件发布指南

## 发布插件

通过 hx 选中要发布的插件，右键选择发布到插件市场，更新插件版本，按需选中上传当前项目（github 地址下），填写更新日志，选择 uniappx 最低兼容版本号，其余选项按需选择或填写，完成后点击提交

## 修改 package.json

发布结束之后需要复制插件在插件市场的链接，比如 [https://ext.dcloud.net.cn/plugin?id=30347](https://ext.dcloud.net.cn/plugin?id=30347)，在对应插件的 `package.json` 中更新 `isExt`、`extUrl` 字段。

## 文档处理

> 只会从 `alpha` 分支同步代码并用以生成文档

1. 修改语法仓库的 `modules.json` 文件，添加发布插件的具体信息，以便 issues 系统能正确关联此插件的相关问题

### 文档会读取插件什么内容？

1. 文档会自动加载插件根目录的 `README.md`/`readme.md` 文件内容显示
2. 会判断 `package.json` 中的 `isExt`、`extUrl` 字段用以显示，其中 `isExt` 为 `true` 表示该插件为扩展插件，`extUrl` 为插件在插件市场的链接（主要是数字 id 作为链接时需要配置）

### 文档示例怎么显示？

1. `示例`左侧会显示 `hello uni-app x` 项目中对应的示例代码
   1. 如：`uni-combobox` 插件，会以组件名称（uni-combobox）为准，去除 `uni-` 前缀在 `uni-ui-x/` 目录下查找示例
2. 可以在 `package.json` 中配置额外要显示的示例，如 `uni-tab-bar`；其中 `id` 还可以配置这个示例跟随哪个组件显示

# 注意事项

- 仓库根目录的 `README.md` 必须单独提交，不能与其他代码混在同一个提交中。每次需要将该文档更新到现网时，先单独提交到 `dev` 分支，然后将该提交 cherry-pick 到 `alpha` 和 `main` 分支。
- 发布到插件市场后的文档只有 `查看文档` 字样，点击会跳转到官方文档的此插件页面，此修改有脚本自动完成，详见 `plugin/restore_readme.js` 和 `plugin/update_readme.js` 脚本。
