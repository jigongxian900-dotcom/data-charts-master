# 经营周报与月报

## 公开原件与可复用做法

| 原件 | 观察到的读法 | 放进见数的做法 |
| --- | --- | --- |
| [美团餐饮经营报告](https://h5.dianping.com/app/cs-faas-page/saas-mvp/video-detail.html?id=2135) · 商家帮助 | 默认最近完整周，可按门店和周期阅读。营业分析先看营业额、收入、订单与单均价，再看诊断、趋势和渠道。 | 同级指标并列放首屏。按完整周期比较，从总览跳到本期最值得查的维度。 |
| [TikTok Shop 周报指南](https://seller-us.tiktok.com/university/essay?knowledge_id=3068864036783880&lang=en) · 商家指南 | 先读成交、订单等结果和主要问题，再下钻渠道、内容、商品及健康风险。选择少量优先事项，下周看对应结果。 | 周报主图举证最影响判断的变化。内部经营报表有明确责任时，给动作、对象和下周复核指标。 |
| [TikTok Shop 月度复盘](https://seller-us.tiktok.com/university/essay?knowledge_id=5898943267702529) · 商家指南场景 5 | 同一组指标按本月和上月对照，按日或周看节奏。 | 对照先核对期间和口径。选择能解释变化的粒度，并在卡片上标明比较期。 |
| [台积电 2026 年 10 月营收报告](https://pr.tsmc.com/chinese/news/3349) · 企业公开月报 | 合并营收领读，随后分别给月环比、月同比和年初至今同比。 | 月报先读主指标，辅助项写清比较基准。单月和累计各自承担判断。 |
| [蔚来 2026 年 11 月交付公告](https://ir.nio.com/news-releases/news-release-details/nio-inc-provides-november-2026-delivery-update/) · 企业月度披露 | 集团交付和年内累计先出现，正文再拆三个品牌。 | 让集团交付承担主卡，把两期品牌差额对平之后再画桥接图，分清环比与同比。 |

## 可重建成品

| 成品 | 首屏读法 | 输入与来源 |
| --- | --- | --- |
| [库存周报](operations-weekly.html) | 四张并列卡读本周、上周和六周走势。图示汽油增加主要集中在哪一周，文末标下期观察 | [起稿计划](operations-weekly.json) · [EIA 周库存](https://www.eia.gov/dnav/pet/pet_stoc_wstk_dcu_NUS_W.htm) |
| [蔚来交付月报](operations-monthly.html) | 集团交付与小趋势领读，右边并读同比和累计，随后核对环比变化与上年同月 | [起稿计划](operations-monthly.json) · [蔚来 2026 年 11 月](https://ir.nio.com/news-releases/news-release-details/nio-inc-provides-november-2026-delivery-update/) |
| [能源价格周报](weekly.html) | 左侧看本周与上周，右侧同幅追到五周的价格变化 | [起稿计划](weekly.json) · [EIA 公路柴油零售周均价](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=pet&s=EMD_EPD2D_PTE_NUS_DPG) |
| [纽约市公共交通月报](monthly.html) | 上方看当月总差额，通栏拆分公交、地铁与无障碍接送，再看累计方向和月度实绩 | [起稿计划](monthly.json) · [MTA 10 月报告，第 12 页](https://www.mta.info/document/192141#page=12) · [月度实绩取数说明](../report-formats/README.md#数据出处与复算) |

在技能目录运行以下命令。两个卡片样板都用同一个报告入口生成单文件 HTML。

```sh
node scripts/build_editorial_report.cjs examples/period-reports/operations-weekly.json weekly.html
node scripts/build_editorial_report.cjs examples/period-reports/operations-monthly.json monthly.html
```

复制计划时先重算当期和参照，再更新标题、主图和复核事项。卡片只看一个观测值时，用 `value`。有可比时序时，用 `trend` 或 `columns`。比目标用 `goal`。按[周期报告排版](../../references/report-layouts.md#经营周报与月报)实看字号、单位和证据顺序。

## 补充数据来源

- 库存周报取 2026 年 10 月 16 日至 11 月 20 日的六次周末观测，千桶除以 10 转万桶。主图的周差额由相邻周末库存相减。 [商业原油](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WCESTUS1) · [汽油](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WGTSTUS1) · [馏分燃料油](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WDISTUS1) · [航空煤油](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WKJSTUS1)
- 蔚来月报以集团本月交付作为此样板的主指标。各期交付量和累计数来自公司公告。正文先用 2026 年 10 月和 11 月对比，再用 2025 年和 2026 年 11 月同比。 [2026 年 7–11 月公告索引](https://ir.nio.com/news-events/news-releases) · [2026 年 10 月](https://ir.nio.com/news-releases/news-release-details/nio-inc-provides-october-2026-delivery-update) · [2025 年 11 月](https://ir.nio.com/news-releases/news-release-details/nio-inc-provides-november-2025-delivery-update)
