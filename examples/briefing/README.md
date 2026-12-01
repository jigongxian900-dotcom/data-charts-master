# 两期工单的 16:9 演示

[打开三页演示](index.html) · [表述与图表计划](source.json) · [双构图输入](draft.json)

原创合成数据。封面一页呈现完成量的相对变化和返工率的百分点变化，各自保留两期原值。正文先比较完成量，再用同尺端点解释返工率。

在技能根目录运行以下命令。需要 Node.js 20 或更新版本。

```sh
node scripts/build_editorial_deck.cjs examples/briefing/source.json briefing.html
```

对照两种构图需要 [Playwright](https://playwright.dev/docs/intro) 和 Chromium。使用现有安装，或在工作项目安装 Playwright 后运行 `npx playwright install chromium`。如需指定 Chromium 可执行文件，设置 `JEE_BROWSER_PATH`。依赖装在其他目录时，`PLAYWRIGHT_MODULE` 可指向实际模块。

```sh
node scripts/briefing_drafts.cjs render examples/briefing/draft.json drafts/
```

查看 `drafts/review.html`，按原速打开两稿。以实际画面的取舍填写 `decision.json`，例如 `{"selected":"wide","reason":"第2页通栏展示两期与数值，后排更易看清"}`。再运行以下命令保存选中的实渲版本。

```sh
node scripts/briefing_drafts.cjs select drafts/ decision.json briefing.html
```

[演示制作方法](../../references/briefing-production.md)
