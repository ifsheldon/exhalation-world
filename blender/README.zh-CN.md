# 构建工作室

[English](README.md) · [返回游戏介绍](../README.zh-CN.md)

![六组记忆组件悬在头顶，解剖学家正透过黄铜目镜观察](../docs/images/anatomist.jpg)

Blender 工程记录了自我检查的一个瞬间。
六组记忆组件悬在解剖学家上方，露出头部中央的机械结构。
从成排的气瓶到金箔的转轴，七个机位共享同一组 5,200 个场景对象。

## 重建场景

使用 Blender 5.3.1 及其自带的 Python、NumPy 和 glTF 导出器。
先确保能在终端调用 `blender`，然后在仓库根目录运行以下命令。
网页游戏已包含 [workshop.glb](../src/games/fourth-note/workshop.glb)。

**请先另存手动修改过的工程。**
完整构建会写入 `Exhalation.blend`，并覆盖指定要渲染的图片。
想先检查效果，可以生成一张小尺寸预览，保留现有工程。

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/build.py -- --draft 960 --samples 12 --cpu --render Portrait
```

打开 `drafts/Portrait.png` 查看结果。
以下命令会生成可编辑的场景，并重新打开工程，检查机位、共享对象、输出尺寸和合成节点。

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/build.py
blender -b Exhalation.blend --python-exit-code 1 -P blender/verify.py
```

在 Blender 中，通过顶部的场景选择器切换视角，按 **F12** 使用 Cycles 渲染。
工程默认以实体着色模式打开。

## 渲染图集

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/build.py -- --render Portrait Workshop Cognition Hands Inspection Profile Microscope
bun run plates
```

第一条命令会重建场景，最多进行 96 次采样，将 16 位 PNG 输出到 `renders/`。
[安装网页依赖](../README.zh-CN.md#本地运行)后，第二条命令会读取全部七张原图、移除元数据，并更新原始分辨率的 JPEG 和工作室封面。
原始渲染图、预览和可编辑的 Blender 工程都只保留在本机。

| 视角 | 观察重点 | 像素尺寸 |
| --- | --- | --- |
| [Portrait](../public/plates/Portrait.jpg) | 面部固定装置、打开的头部和悬挂的记忆组件 | 2700 × 2520 |
| [Workshop](../public/plates/Workshop.jpg) | 十二只气瓶、分气管和挂钟 | 2880 × 2400 |
| [Cognition](../public/plates/Cognition.jpg) | 金箔和供气铜管 | 2400 × 1600 |
| [Hands](../public/plates/Hands.jpg) | 操纵台上的机械手指 | 2160 × 1440 |
| [Inspection](../public/plates/Inspection.jpg) | 目镜和通向头部的管线 | 2880 × 1800 |
| [Profile](../public/plates/Profile.jpg) | 四枚棱镜和后方的显微镜 | 2160 × 1800 |
| [Microscope](../public/plates/Microscope.jpg) | 从左侧物镜观察到的金属丝网 | 2160 × 1440 |

## 导出可动模型

```sh
blender -b Exhalation.blend --python-exit-code 1 -P blender/export_workshop.py
bun run test
bun run build
```

导出脚本读取当前场景，替换 `src/games/fourth-note/workshop.glb`。
它会对活动部件分组，设置关节支点，并为每片金箔保存转轴。
导出过程保留原始 Blender 工程。

修改 [mind.py](mind.py) 的几何结构时，请为每片金箔保留六个顶点，其中前两个顶点定义转轴。
游戏中的[检查动画](../src/games/fourth-note/inspection.ts) 协调手臂、目镜和镊子的运动。
[动作测试](../src/games/fourth-note/rig.test.ts) 会加载导出的 GLB，验证各活动部件之间的配合。
