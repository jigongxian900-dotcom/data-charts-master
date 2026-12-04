# 最终留出题：七日累计供需余额

`reviewed.html`为修订交互版，`static.html`为无脚本全量版，`verified-original.pdf`为实际生成并审读的原题7页PDF。`baseline.html`为同题冻结朴素表，依赖baseline-source.json下载原值；基线不会随替换数据自动重建。

首稿计算和一次预注册双变更均通过独立验收；首稿呈现仍有不足：窄窗藏第7日/期末、正常红字、默认A、鼠标屏下详情、静态伪按钮。修后分别复验，不能把修后表现算作冷启动首稿能力。

使用：点某SKU/日或使用Tab、Enter定位；SKU/日下拉也可操作；返回或Escape恢复全景与原焦点。全量JSON真实下载与输入一致。B第3日开始缺口但期末+2，D从第3日起累计未知。负值是供需缺口/积欠，不是实际负库存；上界不是估计值或充足证明。

重建：
```
node builder.cjs C:\path\source.json C:\path\output
```
输出reviewed.html/static.html/derived.json，不覆盖同路径输入。固定日序1–7，输入skus含唯一id/name/initial/demand/arrivals；初始非负，需求/到货是7个非负数或null。缺失累计持续未知，明确约束下才显示单侧界。不是任意时序预测或最优采购引擎。

独立验证原题与一次双变更（B到货提前，D未知需求改0）、800/1024/1440、键鼠、实际JSON、实际PDF与静态台账。图更适合解释中间缺口/未知路径，朴素表更紧凑地全量查数；窄窗完整显示的代价是更长页面，PDF仍7页。不宣称全面领先或95分，不含手机专项/物理打印机测试。
