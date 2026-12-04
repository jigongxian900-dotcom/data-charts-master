# 看分布，再查样本关系

- [连续报告](swarm.html)。用蜂群保留 342 条有效鳍长。图下看中位数和样本数，选一个点核对原记录。下文从鳍长转到岛屿采样，再沿关系线核对各岛采到哪些物种。
- [16:9 演示](slides.html)。用同一来源走三页。先问鳍有多长，再比较同尺分布，最后说明按岛比较时要检查样本构成。
- [有向依赖](dependencies.html)。以构造的运维流程演示箭头、上游和下游查询、移动节点及恢复布局。

企鹅原值来自 [Palmer Penguins](https://allisonhorst.github.io/palmerpenguins/)。分布排除两条缺鳍长记录。采样关系保留全部 344 条。节点为同尺寸，边的详情给组合样本数。

在技能目录运行 `node examples/distribution-and-network/build.cjs` 重建三份 HTML。输入样式见[逐条分布与关系网络](../../references/chart-catalog.md#逐条分布与关系网络)。
