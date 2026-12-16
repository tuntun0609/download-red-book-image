# 小红书图片下载

基于 WXT、React 和 TypeScript 的浏览器扩展，使用 Bun 管理依赖和运行脚本。

## 使用方法

在小红书网页版打开一篇图文笔记，点击图片左上角的「下载全部原图」，也可以在扩展弹窗中点击同名按钮。下载期间请保留笔记所在的标签页。安装或更新扩展后，请刷新已打开的小红书页面。

- 单图直接保存，多图保存为一个 ZIP，解压后按笔记顺序编号。
- 保留平台提供的原图格式，可能是 HEIC、JPEG、PNG 等。扩展不会重新编码图片，也不会擦除作者已嵌入的文字或水印。
- 如果图片列表不完整或某张原图获取失败，页面会提示重试。扩展不会用预览图补位或保存不完整的 ZIP。
- 当前支持图文笔记中的静态图片，不下载视频或实况照片的动态部分。

## 图片来源

内容脚本仅在 `https://www.xiaohongshu.com/*` 运行。点击时读取当前笔记轮播中的图片路径，按轮播索引排除循环副本，保留 `notes_uhdr/` 等文件目录，提取对应的 `fileId`。原文件从小红书的图片服务获取，请求不带 Cookie。文件扩展名根据实际文件头判断，ZIP 仅打包，不转码。

平台存储的原文件可能已经过平台处理。网页结构和图片服务地址变更都可能影响下载。

## 本地开发

本地验证环境为 Node.js 22.20.0 和 Bun 1.4.0。

```sh
bun install --frozen-lockfile
bun run dev
```

安装依赖时会自动运行 `wxt prepare`，生成 TypeScript 所需的 `.wxt/` 目录。弹窗组件位于 `entrypoints/popup/App.tsx`，扩展配置位于 `wxt.config.ts`。

## 检查与构建

| 命令 | 用途 |
| --- | --- |
| `bun test` | 检查图片提取、排序、文件内容和错误处理 |
| `bun run compile` | 执行 TypeScript 类型检查 |
| `bun run build` | 构建 Chrome Manifest V3 扩展到 `.output/chrome-mv3/` |
| `bun run zip` | 重新构建并在 `.output/` 中生成 ZIP 压缩包 |

手动加载时，在 Chrome 扩展程序页面开启开发者模式，点击「加载已解压的扩展程序」，选择 `.output/chrome-mv3/`。点击工具栏中的插件图标即可查看弹窗。

## 发布新版本

每次推送到 `master`，[发布工作流](.github/workflows/release.yml) 都会读取 `package.json` 的 `version`。例如，版本 `0.1.0` 对应标签 `v0.1.0`。

- 如果该标签或对应的 GitHub Release 已存在，工作流会跳过安装依赖、测试和打包。
- 如果两者都不存在，工作流会执行类型检查和测试，打包 Chrome 扩展，并为本次推送的提交创建标签和 GitHub Release，附上 ZIP。

发布下一个版本时，将 `version` 改为新版本号（如 `0.1.1`）并推送到 `master`。工作流会自动创建标签，请勿提前创建同名标签。
