# 三道经营汇报实题

三套 HTML 使用同一生成入口和固定 16:9 画布。每套含正文和附页，可离线打开。方向键翻页，F 全屏，R 重播当页。

| 题目 | 起稿数据 | 主要关系 |
| --- | --- | --- |
| LEGO 集团利润与现金 | [cash.json](cash.json) | 共用尺度比较增速，按费用和营运资金解释现金流变动 |
| 英国铁路服务考核 | [rail.json](rail.json) | 实际、同比、目标分别编码，按达标差复盘区域 |
| 维基媒体基金会筹款 | [donors.json](donors.json) | 筹款收入与新增捐赠者分开核对，比较同一落点的两条路径 |

在技能根目录运行下面的命令。换案例时，将 `cash.json` 改为表中对应文件。

```powershell
node scripts/build_editorial_deck.cjs examples/briefing/cash.json briefing.html
```

换数据时先复算同比、目标差和构成。按[现场汇报成稿](../../references/briefing-production.md)重排故事、图形和动效。
