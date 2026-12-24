<h1 align="center">
  <img src="public/icon/128.png" width="96" height="96" alt="小红书图片下载 Logo">
  <br>
  小红书图片下载
</h1>

一款用于[小红书网页版](https://www.xiaohongshu.com/explore)的 Chrome 扩展。点击「下载全部原图」，即可保存图文笔记里的静态图片，也可以提取多张图片合成的视频笔记中保留的原图。

## 界面预览

<img src="docs/images/interface.png" width="800" alt="左侧为示例笔记图片，左上角有深色的下载全部原图按钮。右侧为扩展弹窗，包含红色下载按钮和打开小红书链接。">

- **笔记页面（左）**：图片左上角会出现深色的「下载全部原图」按钮。点击后，按钮会显示进度，例如「获取原图 2/3」。图中的风景插画是示例内容。
- **扩展弹窗（右）**：点击 Chrome 工具栏里的扩展图标，即可用红色按钮下载当前笔记的图片。底部的「打开小红书」可以直接进入小红书网页版。

## 安装到 Chrome

### 1. 准备扩展文件

如果 [GitHub Releases](https://github.com/tuntun0609/download-red-book-image/releases) 已有发布版本，展开对应版本的 **Assets**，下载文件名以 `-chrome.zip` 结尾的压缩包，解压到打算长期保留的文件夹，然后直接进行第 2 步。

如果还没有发布包，或你下载的是 **Source code (zip)**，请先从源码构建。安装 [Node.js](https://nodejs.org/) 和 [Bun](https://bun.sh/)，解压源码，在包含 `package.json` 的项目目录中打开终端，运行以下命令。

```sh
bun install --frozen-lockfile
bun run build
```

构建完成后，扩展文件位于 `.output/chrome-mv3/`。在 macOS 的文件选择窗口中，按 `⌘ + Shift + .` 可以显示隐藏的 `.output` 目录。

### 2. 加载扩展

1. 在 Chrome 地址栏输入 `chrome://extensions/` 并回车。
2. 打开右上角的「开发者模式」，点击「加载已解压的扩展程序」。
3. 选择**直接包含 `manifest.json` 的文件夹**。使用发布包时选择解压后的目录，使用源码时选择 `.output/chrome-mv3/`。
4. 确认扩展列表中出现「小红书图片下载」，然后刷新已打开的小红书页面。想让图标常驻工具栏，可以在拼图菜单中固定该扩展。

安装后请保留加载的文件夹。更新时，将新版本解压或构建到原目录，在扩展管理页点击该扩展的重新加载按钮，再刷新笔记页面。

## 下载图片

打开图文笔记或多图合成的视频笔记，等页面加载后，在图片或播放器左上角点击「下载全部原图」。如果顶部有 AI 内容等提示条，按钮会移到提示条下方靠右的位置。也可以从扩展弹窗下载。**下载期间可以关闭弹窗，请保留笔记标签页**。看到「已发起下载」后，可以在 Chrome 的下载记录中查看文件。

| 笔记内容 | 保存结果 |
| --- | --- |
| 一张图片 | 直接保存图片文件，保留原始格式 |
| 多张图片 | 保存为一个 ZIP，解压后按笔记顺序编号，例如 `01.jpg`、`02.heic`、`03.png` |
| 多图合成的视频，网页保留了完整的图片列表 | 按列表顺序将原图打包为 ZIP，不截取视频帧，也不保存视频和配乐 |

文件名取自笔记标题，能识别笔记 ID 时会附在标题后面。没有标题时，默认使用「小红书笔记」。

这里的「原图」指小红书图片服务提供的原文件，平台可能已经处理过。扩展不会重新编码图片或移除图中已有的文字、水印。当前仅支持静态图片，不下载视频或实况照片的动态部分。

## 常见问题

### 为什么看不到下载按钮？

请确认已进入小红书网页版的笔记详情页。安装或更新扩展后，需要刷新之前打开的页面。视频笔记只有在网页提供至少两张图片且能识别完整列表时才显示按钮。仅提供封面或视频文件的笔记不支持提取原图。

### 提示「图片未加载完整」或「第 2 张原图获取失败」怎么办？

等笔记图片加载完成后重试，必要时刷新页面。若有原图获取失败，扩展会停止本次下载，不会用预览图替代或保存缺图的 ZIP。

### 为什么下载的是 HEIC 文件？

扩展会根据文件内容识别格式。若设备无法预览 HEIC，可以用支持该格式的看图工具打开，或自行转换为 JPEG。

## 本地开发

项目使用 WXT、React 和 TypeScript，已在 Node.js 22.20.0 和 Bun 1.4.0 下验证。安装依赖时会自动执行 `wxt prepare`，生成 TypeScript 所需的 `.wxt/` 目录。扩展配置位于 [wxt.config.ts](wxt.config.ts)。

| 命令 | 用途 |
| --- | --- |
| `bun run dev` | 启动 Chrome 扩展开发环境 |
| `bun test` | 检查图片提取、排序、文件内容和错误处理 |
| `bun run compile` | 执行 TypeScript 类型检查 |
| `bun run build` | 构建 Chrome Manifest V3 扩展到 `.output/chrome-mv3/` |
| `bun run zip` | 重新构建并在 `.output/` 中生成 Chrome 安装包 |

运行 `bun run build` 后，用浏览器打开 [tests/button.html](tests/button.html)。页面显示 `PASS` 表示普通笔记、动态加载提示条、其他高层级遮罩和移除遮罩四种情况下，按钮位置和点击目标均符合预期。

[内容脚本](entrypoints/content/index.ts)仅在 `https://www.xiaohongshu.com/*` 运行。[弹窗](entrypoints/popup/App.tsx)通过消息触发同一下载流程。图文笔记从轮播组件按索引提取图片并排除循环副本。视频笔记由[页面脚本](entrypoints/gallery.content.ts)读取当前笔记的 `imageList`，只将笔记 ID 和有序的图片文件 ID 写到播放器容器上。点击下载时，扩展[核对笔记和图片路径](lib/note.ts)，保留 `notes_uhdr/`、`notes_pre_post/` 等目录，再[请求原文件并打包](lib/download.ts)。原图请求不携带 Cookie。平台页面结构或图片服务地址的变化可能影响下载。

## 发布新版本

每次推送到 `master`，[发布工作流](.github/workflows/release.yml) 都会读取 `package.json` 的 `version`。例如，版本 `0.1.0` 对应标签 `v0.1.0`。

- 如果该标签或对应的 GitHub Release 已存在，工作流会跳过安装依赖、测试和打包。
- 如果两者都不存在，工作流会执行类型检查和测试，打包 Chrome 扩展，并为本次推送的提交创建标签和 GitHub Release，附上 ZIP。

发布下一个版本时，将 `version` 改为新版本号（如 `0.1.1`）并推送到 `master`。工作流会自动创建标签，请勿提前创建同名标签。
