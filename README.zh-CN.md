# Paseo Games

[English](README.md)

把你的 [Paseo](https://paseo.sh) 工作区和 Agent 画成像素游戏。第一个游戏是农场：项目是一片地，工作区是地里的一块田，Agent 是田里的一株植物，旁边有照看它的农夫，完成的工作留在田里等你收获。

![世界地图：每个工作区是一块田，每个 Agent 是一株植物](assets/screenshots/map.zh-CN.png)

具体有哪些内容、读取哪些数据、有什么限制，见 [OVERVIEW.zh-CN.md](OVERVIEW.zh-CN.md)。

## 安装

需要 Paseo 0.22.4 或更高版本。

```bash
paseo plugin install git:huangguang1999/paseo-games
```

在「设置 → 外观」里选择「像素农场」。模式（简洁、标准、详细）、白天或夜晚、季节、界面字体在「设置 → 插件 → Paseo Games」里改。有多台主机时，每台都要安装。

插件是受信任的代码，在你的电脑上运行，没有沙箱隔离。和安装其他插件一样，请先看过源码。

## 与 better-paseo 一起使用

两个插件可以同时安装。Paseo Games 负责农场画面和 Paseo 的图标，[better-paseo](https://github.com/RoundRedDot/better-paseo) 提供时间线、任务面板和翻译，互相不依赖。

## 做一个新游戏

核心代码负责读取工作区和 Agent、排好页面；一个游戏只需要说明东西长什么样：颜色、文字、图标和几个绘制函数。步骤见 [CONTRIBUTING.md](CONTRIBUTING.md)，代码结构和规则见 [AGENTS.md](AGENTS.md)。

## 许可证

MIT，见 [LICENSE](LICENSE) 和 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本项目与任何现有游戏没有关联，所有图片和声音都是为它制作的。
