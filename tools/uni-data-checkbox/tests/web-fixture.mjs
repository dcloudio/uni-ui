// Build an isolated official Web Vapor fixture; browser interactions stay in CUA.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const root = process.env.DATA_CHECKBOX_FIXTURE_DIR
if (!root || !path.isAbsolute(root)) throw new Error('Set DATA_CHECKBOX_FIXTURE_DIR to an absolute temporary folder')
const sourceRoot = process.env.DATA_CHECKBOX_FIXTURE_SOURCE || repo
fs.mkdirSync(path.join(root, 'pages/review'), { recursive: true })
for (const file of ['manifest.json', 'main.ts', 'theme.json', 'uni-spec.css', 'index.html']) fs.copyFileSync(path.join(sourceRoot, file), path.join(root, file))
fs.cpSync(path.join(sourceRoot, 'uni_modules/uni-data-checkbox-x'), path.join(root, 'uni_modules/uni-data-checkbox-x'), { recursive: true })
fs.writeFileSync(path.join(root, 'App.uvue'), '<script setup lang="ts">onLaunch(()=>{})</script><style>@import "./uni-spec.css";</style>')
fs.writeFileSync(path.join(root, 'package.json'), '{"private":true}')
fs.writeFileSync(path.join(root, 'tsconfig.json'), '{"compilerOptions":{"ignoreDeprecations":"6.0"}}')
fs.writeFileSync(path.join(root, 'vite.config.js'), "const uni=require('@dcloudio/vite-plugin-uni').default;module.exports={plugins:[uni()]};")
const originalExample = path.join(sourceRoot, 'pages/uni-ui/data-checkbox/data-checkbox.uvue')
fs.mkdirSync(path.join(root, 'pages/uni-ui/data-checkbox'), { recursive: true })
fs.copyFileSync(originalExample, path.join(root, 'pages/uni-ui/data-checkbox/data-checkbox.uvue'))
fs.mkdirSync(path.join(root, 'common'), { recursive: true })
fs.copyFileSync(path.join(sourceRoot, 'common/uni.css'), path.join(root, 'common/uni.css'))
fs.writeFileSync(path.join(root, 'pages.json'), JSON.stringify({ pages: [{ path: 'pages/review/index', style: { navigationStyle: 'custom' } }, { path: 'pages/uni-ui/data-checkbox/data-checkbox', style: { navigationStyle: 'custom' } }], globalStyle: { navigationStyle: 'custom' } }))
fs.writeFileSync(path.join(root, 'pages/review/index.uvue'), `<template>
 <view class="spec-toolbar"><button v-for="s in scenes" :key="s" size="mini" @click="scene=s">{{s}}</button></view>
 <text class="spec-heading">{{scene}}</text>
 <template v-if="scene==='同行与列表'">
  <view class="spec-block" id="default-single"><text class="spec-caption">默认 · 单选</text><uni-data-checkbox v-model="single" :localdata="options" /></view>
  <view class="spec-block" id="default-multi"><text class="spec-caption">默认 · 多选 / 已选禁用</text><uni-data-checkbox v-model="values" :localdata="options" multiple /></view>
  <view class="spec-block" id="list-left"><text class="spec-caption">列表 · 原生选择控件</text><uni-data-checkbox v-model="single" :localdata="options" mode="list" /></view>
  <view class="spec-block" id="list-right"><text class="spec-caption">列表 · 多选 / 右勾 / 已选禁用</text><uni-data-checkbox v-model="values" :localdata="options" mode="list" multiple icon="right" /></view>
 </template>
 <template v-if="scene==='按钮与标签'">
  <view class="spec-block" id="button-single"><text class="spec-caption">连续按钮 · 单选</text><uni-data-checkbox v-model="single" :localdata="options" mode="button" /></view>
  <view class="spec-block" id="button-multi"><text class="spec-caption">连续按钮 · 多选</text><uni-data-checkbox v-model="values" :localdata="options" mode="button" multiple /></view>
  <view class="spec-block" id="tag-single"><text class="spec-caption">独立标签 · 单选</text><uni-data-checkbox v-model="single" :localdata="options" mode="tag" /></view>
  <view class="spec-block" id="tag-multi"><text class="spec-caption">独立标签 · 多选 / 已选禁用</text><uni-data-checkbox v-model="values" :localdata="options" mode="tag" multiple /></view>
  <view class="spec-block" id="button-disabled"><text class="spec-caption">整组禁用 · 保留已有值</text><uni-data-checkbox v-model="values" :localdata="options" mode="button" multiple disabled /></view>
 </template>
 <template v-if="scene==='长标签'">
  <view class="spec-block" id="long-default"><text class="spec-caption">默认 · 自然宽度与完整换行</text><uni-data-checkbox v-model="single" :localdata="longOptions" /></view>
  <view class="spec-block" id="long-list"><text class="spec-caption">列表 · 首行锚定 / 右勾留位</text><uni-data-checkbox v-model="single" :localdata="longOptions" mode="list" icon="right" /></view>
  <view class="spec-block" id="long-button"><text class="spec-caption">连续按钮 · 段内换行</text><uni-data-checkbox v-model="single" :localdata="longOptions" mode="button" /></view>
  <view class="spec-block" id="long-tag"><text class="spec-caption">标签 · 自然换行</text><uni-data-checkbox v-model="values" :localdata="longOptions" mode="tag" multiple /></view>
 </template>
 <template v-if="scene==='定制与状态'">
  <view class="spec-block" id="custom-left"><text class="spec-caption">外部类 · 容器/文字/原生控件及选中态</text><uni-data-checkbox v-model="values" :localdata="options" multiple label-class="spec-custom-label" text-class="spec-custom-text" checkbox-class="spec-custom-control" label-selected-class="spec-custom-selected-label" text-selected-class="spec-custom-selected-text" checkbox-selected-class="spec-custom-selected-control" /></view>
  <view class="spec-block" id="custom-right"><text class="spec-caption">外部类 · 右勾32px / 行内距</text><uni-data-checkbox v-model="single" :localdata="options" mode="list" icon="right" label-class="spec-custom-list" icon-class="spec-custom-icon" /></view>
  <view class="spec-block" id="custom-button"><text class="spec-caption">外部类 · 按钮最小段宽由使用者覆盖</text><uni-data-checkbox v-model="single" :localdata="options" mode="button" label-class="spec-custom-segment" /></view>
  <view class="spec-block" id="empty"><text class="spec-caption">无数据 · 五语言默认文案由系统语言决定</text><uni-data-checkbox :localdata="[]" /></view>
  <view class="spec-block" id="empty-long"><text class="spec-caption">长空态 · 使用者提供的emptyText</text><uni-data-checkbox :localdata="[]" empty-text="一段很长的空数据说明，需要完整换行并自然增高。Aucune donnée disponible pour cette sélection." empty-text-class="spec-custom-empty" /></view>
 </template>
 <template v-if="scene==='加载与错误'">
  <text class="spec-caption">受控datacom状态夹具，非真实云查询/恢复验收</text>
  <view class="spec-block" id="controlled-status"><uni-data-checkbox collection="__fixture_status__" empty-text="已加载空列表" /></view>
  <view class="spec-toolbar"><button size="mini" @click="cloudPending">等待状态</button><button size="mini" @click="cloudError">错误状态</button><button size="mini" @click="cloudEmpty">空列表状态</button></view>
  <text class="spec-log">{{JSON.stringify({loading: statusDatacom.loading, error: statusDatacom.errorMessage})}}</text>
 </template>
 <template v-if="scene==='动态状态'">
  <view class="spec-toolbar"><button size="mini" @click="mode=mode==='default'?'button':'default'">切换mode</button><button size="mini" @click="icon=icon==='left'?'right':'left'">切换icon</button><button size="mini" @click="disabled=!disabled">切换disabled</button><button size="mini" @click="min=min===0?1:0">切换min</button><button size="mini" @click="max=max===3?1:3">切换max</button><button size="mini" @click="reset">重置状态</button></view>
  <text class="spec-log">{{JSON.stringify({mode,icon,disabled,min,max,bound,updates,changes})}}</text>
  <view class="spec-block" id="dynamic"><uni-data-checkbox v-model="bound" :localdata="options" multiple :mode="mode" :icon="icon" :disabled="disabled" :min="min" :max="max" @update:modelValue="updates++" @change="changes++" /></view>
  <text class="spec-caption">初始source.selected，父级不回写；展示props切换不得丢选</text>
  <view class="spec-block" id="source-selected"><uni-data-checkbox :model-value="emptyValues" :localdata="sourceOptions" multiple :mode="mode" :icon="icon" :disabled="disabled" :min="min" :max="max" /></view>
  <text class="spec-caption">无父级回写：先选乙，再切props，内部选择保留</text>
  <view class="spec-block" id="no-feedback"><uni-data-checkbox :model-value="emptyValues" :localdata="options" multiple :mode="mode" :icon="icon" :disabled="disabled" :min="min" :max="max" /></view>
 </template>
</template>
<script setup lang="ts">
const scenes=['同行与列表','按钮与标签','长标签','定制与状态','动态状态','加载与错误'];
const originalUseDatacom=uniCloud.useDatacom;
const statusDatacom:any=reactive({loading:true,errorMessage:'',resData:[],easyGet:()=>{},refresh:()=>{},reset:()=>{}});
uniCloud.useDatacom=(props:any)=>props.collection==='__fixture_status__'?statusDatacom:originalUseDatacom(props);
function cloudPending(){statusDatacom.loading=true;statusDatacom.errorMessage='';}
function cloudError(){statusDatacom.loading=false;statusDatacom.errorMessage='受控加载失败：请检查数据来源后重试。Erreur de chargement des données.';}
function cloudEmpty(){statusDatacom.loading=false;statusDatacom.errorMessage='';}
const scene=ref('同行与列表'),single=ref('a'),values=ref(['a','c']),bound=ref(['a']),emptyValues=[];
const mode=ref('default'),icon=ref('left'),disabled=ref(false),min=ref(0),max=ref(3),updates=ref(0),changes=ref(0);
const options=[{text:'阅读 Reading',value:'a'},{text:'运动 Sports',value:'b'},{text:'已选禁用',value:'c',disabled:true}];
const sourceOptions=[{text:'源默认选中',value:'a',selected:true},{text:'乙',value:'b'}];
const longOptions=[{text:'短标签',value:'a'},{text:'完整长标签：阅读与运动 Reading and sports，文字自然换行后标记仍锚定第一行。',value:'b'},{text:'AnticonstitutionnellementLongUnbroken0123456789',value:'c'}];
function reset(){mode.value='default';icon.value='left';disabled.value=false;min.value=0;max.value=3;bound.value=['a'];updates.value=0;changes.value=0;}
</script>
<style>
page{padding:16px;box-sizing:border-box;background-color:var(--uni-page-bg);}
.spec-toolbar{display:flex;flex-direction:row;flex-wrap:wrap;margin-bottom:12px;}
.spec-heading{font-size:18px;line-height:26px;color:var(--uni-text);margin-bottom:8px;}
.spec-caption{font-size:12px;line-height:18px;color:var(--uni-secondary-text);margin-bottom:8px;}
.spec-block{margin-bottom:16px;min-width:0;}
.spec-log{font-size:12px;line-height:18px;color:var(--uni-secondary-text);white-space:pre-wrap;word-break:break-all;}
.spec-custom-label{padding:4px 12px;background-color:var(--uni-secondary-bg);}
.spec-custom-text{font-size:17px;line-height:24px;}
.spec-custom-control{background-color:var(--uni-system-green);}
.spec-custom-selected-label{border-width:2px;border-style:solid;border-color:var(--uni-system-green);}
.spec-custom-selected-text{color:var(--uni-system-green);}
.spec-custom-selected-control{color:var(--uni-system-orange);}
.spec-custom-list{padding-left:20px;padding-right:20px;}
.spec-custom-icon{font-size:32px;color:var(--uni-system-green);}
.spec-custom-empty{color:var(--uni-secondary-text);}
.spec-custom-segment{min-width:28px;padding:6px 10px;font-size:15px;}
</style>`)
const plugins = process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins'
execFileSync(process.execPath, [path.join(plugins, 'uniapp-cli-vite/node_modules/@dcloudio/vite-plugin-uni/bin/uni.js'), 'build', '-p', 'h5'], { cwd: root, env: { ...process.env, UNI_PROJECT_TYPE: 'hbuilder', UNI_HBUILDERX_PLUGINS: plugins, UNI_INPUT_DIR: root, UNI_OUTPUT_DIR: path.join(root, 'dist'), UNI_APP_X: 'true', UNI_APP_X_VAPOR: 'true' }, stdio: 'inherit' })
