# 墨笺 StudyCards

一个面向 DeepSeek Harness 的轻量学习插件：把已经整理好的 Markdown 问答笔记，变成可离线打开的抽认卡网页。翻面看答案、标记“已经掌握 / 还需复习”、查看本轮进度，全部在一个无外部依赖的 HTML 文件里完成。

## 功能

- 给 DSH 注册 `study_cards` 工具，输入 `title`、`notes`、`outputPath`，在工作区生成卡片网页。
- 解析 `## 问题` 或 `### 问题` 下的答案；支持行内代码与加粗，代码围栏中的标题不会被误切分。
- 输出单文件 HTML：响应式布局、键盘操作（空格翻面、方向键切换、`1` / `2` 自评）、无网络请求。
- 独立 CLI 与零依赖核心模块，便于脱离 DSH 复用与测试。

## 安装到 DSH

在 DSH 的插件管理器中添加本目录，或解压发布包后通过 `plugin_manager` 的 `install_bundle` 安装。启用后，新会话的 Agent 即可使用 `study_cards` 工具。插件版本针对运行中的 DSH `0.4.0-rc.2` 验证。

## 笔记格式

```markdown
## 什么是 DeepSeek Harness？
一个可以通过插件扩展工具与界面的 AI 编程智能体外壳。

## 如何为 DSH 注册工具？
在 `apply(ctx)` 中调用 `ctx.tools.register()`。
```

## 独立运行

需要 Node.js 20 或更新版本。无需安装任何第三方依赖。

```sh
node bin/study-cards.mjs examples/dsh-notes.md --title "DSH 入门六问" --out demo/deck.html
```

运行测试：

```sh
node --test test/*.test.mjs
```

## 局限

这是一个规则驱动的学习工具：它不总结知识点、不判断答案质量、不做间隔重复调度，也不会持久保存学习进度。笔记需要自己整理成明确的问答结构。

## 许可

MIT License
