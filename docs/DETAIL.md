# 墨笺 StudyCards

把课堂笔记、错题和概念问答整理成 Markdown，再生成一页可离线打开的抽认卡。

## 笔记格式

用二级或三级标题写问题，标题下的正文写答案。代码围栏里的标题不会被误识别。

```markdown
## 什么是 DeepSeek Harness？
一个可以通过插件扩展工具与界面的 AI 编程智能体外壳。

## 如何为 DSH 注册工具？
在 `apply(ctx)` 中调用 `ctx.tools.register()`，并在 `package.json` 的 `dsh.bundle.patch` 指向补丁文件。
```

## DSH 工具

启用本插件后，Agent 可以调用 `study_cards`：

- `title`：卡组标题。
- `notes`：符合上式的 Markdown。
- `outputPath`：工作区内相对输出路径，以 `.html` 结尾。

工具会写出单文件 HTML，并返回卡片数量、输出路径与第一张卡片的提示。

## 独立命令

```text
node bin/study-cards.mjs examples/dsh-notes.md --title "示例卡组" --out demo/deck.html
```

## 边界

本插件只做规则化解析与静态页面生成，不调用模型、不联网、不保存学习进度。问题与答案需要自己整理；生成后请检查内容与格式。
