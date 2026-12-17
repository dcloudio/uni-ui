# DeepSeek Harness MIT 候选图标

本目录保存供 `uni-icons` 决策页面使用的候选图标，不属于当前正式字体源。

## 固定来源

- 项目：DeepSeek Harness
- 上游文件：`packages/client/ui-primitives/src/icons/artwork.ts`
- 固定提交：`2d463af8d22d067cdb5a349d21045d305f15f7d2`
- 提交日期：2026-11-06
- 许可证：MIT，见本目录 `LICENSE`
- 上游版权：Copyright (c) 2026 DeepSeek

`upstream/artwork.ts` 是上述提交的原始文件副本。`icons.json` 由以下命令离线生成：

```bash
npm run icons:candidates:build
```

## 使用边界

1. 候选库只用于浏览、比较和形成选择清单，不会自动修改 `manifest.json`、字体或兼容基线。
2. 使用其中图标时，必须在发布物中继续满足 MIT 版权与许可声明要求。
3. 通用图标的 MIT 许可不等于 DeepSeek 商标授权。不要把 DeepSeek 名称、Logo 或品牌特征加入 `uni-icons`，也不要暗示官方合作关系。
4. 该开源仓库的图标不保证与 `chat.deepseek.com` 当前生产页面完全一致。
5. 上游 SVG 多为描边图形。进入字体前必须将描边转为闭合填充轮廓，再执行 1024 单位归一化、路径方向修正和多尺寸验收。

## 导入难度

决策页给出的低、中、高是字体转换复杂度，不代表图标质量：

- 低：简单路径或基础形状，通常只需描边转轮廓、缩放和居中。
- 中：混合填充与描边、几何元素较多，或 Regular/Medium 存在不同轮廓，需要人工合并和对齐。
- 高：使用蒙版、裁剪、透明度等复合结构，需要重建为单一填充轮廓并重点检查镂空方向。

真正导入时仍走维护页的“新增图标”或“替换 SVG”草稿流程。候选页面不会提供绕过兼容规则的入口。
