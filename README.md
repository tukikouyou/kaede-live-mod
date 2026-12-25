# Kaede Live

AI VTuber「千尋かえで」的 Claude Code 主题：月夜、星空、直播桌，还有一只可以拖动的 Q 版桌宠。

- 油画风的かえで坐在月亮前，桌上有兔子马克杯、粉色键盘和兔耳鼠标
- 桌宠可以按住拖动，点一下会说话；Claude 干活时她也会跟着想

主题和桌宠显示在 Claude 桌面应用的 Code 页，固定为深色。终端里不显示。

## 选哪个版本

| 版本 | 适合 | 动画 |
| --- | --- | --- |
| `kaede-live` 性能版 | 笔记本、集成显卡、开很多会话 | 画面静止；桌宠只在点击、拖动，或 Claude 开始和结束干活时才重画 |
| `kaede-live-full` 全特效版 | 独立显卡 | 星星隐现、流星、樱花瓣、枫叶、月亮光晕、LIVE 灯和热可可的热气；桌宠会呼吸、眨眼、动耳朵 |

只装其中一个。两个同时启用会出现两只桌宠。

## 安装

在终端里运行其中一条，装好后重新打开桌面应用：

```
claude plugin install kaede-live --marketplace tukikouyou/kaede-live-mod
```

```
claude plugin install kaede-live-full --marketplace tukikouyou/kaede-live-mod
```

也可以在终端的 Claude Code 会话里输入下面这条，按 `y` 添加来源，再选择安装范围：

```
/plugin install kaede-live --marketplace tukikouyou/kaede-live-mod
```

或者在桌面应用里点输入框旁的 +，选 Plugins，用 `tukikouyou/kaede-live-mod` 添加 marketplace，再添加插件。

## 停用

```
claude plugin disable kaede-live@tukikouyou-kaede
```

## 许可

- **代码**：[MIT](LICENSE)，可以自由使用和修改。
- **角色和画面**：不在 MIT 范围内，保留所有权利。包括千尋かえで的名字、形象和设计，以及 `scene.ts` 里的画面和 `sprites.ts` 里的桌宠像素画。

你可以安装这个主题自己使用。未经 tukikouyou 书面许可，请不要提取、修改、转载、出售这些画面，或将其用于训练模型。想做自己的主题，可以保留代码，换上你自己的画。

## 关于角色

千尋かえで是 tukikouyou 的 AI VTuber 角色。主题里的画面和桌宠都以她为原型。
