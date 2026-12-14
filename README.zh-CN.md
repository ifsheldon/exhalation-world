# 呼吸

[English](README.md) · 简体中文 · [Blender 工作室](blender/README.zh-CN.md)

四十年来，玛拉总能在正午钟声响起时唱完最后一个音。
今天，她还差整整一句，钟就响了。
城的另一头，一位科学家坐在琴键前，发现两声钟响之间，原本能弹四个音的时间，如今只够弹三个。

《呼吸》包含两款中英双语网页游戏，灵感来自[特德·姜的同名短篇小说](https://www.lightspeedmagazine.com/fiction/exhalation/)。
两款游戏可以按任意顺序游玩，都会涉及原作的核心发现。

![玻璃穹顶下的两段故事](docs/images/home-zh.jpg)

## 选择故事

| 风邮局 | 第四个音 |
| --- | --- |
| ![机械燕子皮普飞过钟楼，送出第一封信](docs/images/air-post.jpg) | ![近距离观察工作室里转动的金箔](docs/images/fourth-note.jpg) |
| **第一次来这座城，推荐从这里开始。** 化身机械燕子皮普，飞过屋顶，送出四封信。沿途收集城里人的回忆，挑选一段做成明信片带走。 | **走进科学家的工作室。** 跟随引导完成七项实验，或在三维空间里自由探索。沿着棱镜追踪光路，观察科学家如何检查自己的大脑。 |

## 本地运行

用 **Bun** 管理依赖和运行脚本，Astro 还需要 **Node.js 22.23.4 或更高版本**。
仓库已经包含游戏模型、插画和图集，只有修改场景或重新渲染时才需要 Blender。

```sh
bun install --frozen-lockfile
bun run dev
```

打开 Astro 输出的本地地址。
点击画面即可进入游戏，也可以用方向键选择，按 **Enter** 进入。
工作室需要支持 WebGL 2 且已开启图形加速的浏览器。

### 构建与离线游玩

```sh
bun run build
bun run preview
```

- **网页版**　将 `dist/` 的内容放在静态网站根目录。预览命令会在本机启动这个版本。
- **离线版**　构建后直接打开项目根目录的 `index.html`。将它与 `air-post.html`、`fourth-note.html` 和 `gallery.html` 放在一起，即可在四个页面之间跳转。两个游戏文件也可以单独打开。

浏览器允许本地存储时，两款游戏会分别保存进度。
续玩时请使用同一浏览器和地址。
离线文件和网页的存档可能互不相通。

## 操作

| 场景 | 操作方式 |
| --- | --- |
| 两款游戏 | **L** 切换简体中文和英文，**M** 开关声音，**H** 打开帮助。 |
| 风邮局 | 按住**空格键**给皮普的肺充气。点击、拖动、方向键或 **W A S D** 均可控制飞行。途中按**空格键**可以滑翔至下一个目标，按 **B** 打开邮袋。 |
| 第四个音 | 拖动旋转视角，滚轮或双指缩放，按 **R** 复位。飞行时用 **W A S D** 移动，**Q / E** 控制升降，按 **J** 打开实验笔记。 |
| 图集 | 用 **← / →** 切换视角，点击图片查看完整分辨率。 |

两款游戏都使用 Web Audio 在浏览器里合成音乐和音效。
工作室的音乐实验配有视觉提示，镜头切换方式也可以调整。
《风邮局》的署名明信片只在本机生成。

## 参与开发

| 路径 | 内容 |
| --- | --- |
| [src/pages](src/pages) 和 [src/hall](src/hall) | Astro 页面、动态首页和故事选择 |
| [src/lib](src/lib) | 页面链接和语言偏好 |
| [src/games/air-post](src/games/air-post) | 信件、飞行、仪器、音乐和明信片绘制 |
| [src/games/fourth-note](src/games/fourth-note) | Three.js 工作室、实验、镜头运动、角色骨架和配乐 |
| [src/gallery](src/gallery) 和 [public/plates](public/plates) | 双语图注和七张原始分辨率的 JPEG |
| [blender](blender/README.zh-CN.md) | 场景生成、相机验证、渲染和 GLB 导出 |
| [scripts](scripts) | 图集转换和离线 HTML 打包 |

提交修改前，请运行以下检查。

```sh
bun run format:check
bun run check
bun run test
bun run build
```

运行 `bun run format` 可格式化网页源码。
测试覆盖故事推进、存档、语言切换、相机控制，还会加载实际的 GLB 验证角色动作。
修改界面时，请检查中英文和窄屏布局。

## 鸣谢与许可

这是受特德·姜《呼吸》启发的独立项目。
[城市插画说明](src/games/air-post/art/README.md) 收录了生成插画时使用的提示词。
工作室的模型和材质通过 Blender 脚本生成。

- **代码**　采用 [Apache License 2.0](LICENSE)，包括 Blender 脚本。
- **原创内容和文档**　采用 [CC BY 4.0](LICENSES/CC-BY-4.0.txt)，包括美术、模型、音乐、游戏文本和译文，也涵盖写在源码里的创作内容。使用时请署名 **Exhalation contributors**，附上[许可链接](https://creativecommons.org/licenses/by/4.0/)，并说明所做的修改。
- **第三方作品**　项目许可不涵盖原作小说和第三方组件。详见 [NOTICE](NOTICE)。构建时会将依赖的许可声明写入 `dist/licenses.txt` 和每个离线 HTML 文件。
