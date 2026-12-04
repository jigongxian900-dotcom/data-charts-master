# 生成入口与产物门禁

这是工程检查，不是业务正确、完整交互或审美评分。默认不降低要求来制造通过。

## 有界生成

已预聚合、明确适配时：
`python scripts/bounded_build.py request.json NEW_OUTPUT_DIR --skill-dir SKILL_DIR --preflight scripts/artifact_preflight.cjs --contract contract.json`
请求为 `{"intent":"ranking-states","payload":{...}}`。intent支持ranking-states、attainment-states、metric-cards、svg-scenes，payload分别遵循motion_builder、KPI builder或scene_html原契约。svg-scenes只支持已核算的矩形/圆/线场景，不自动聚合业务数据。不处理自然语言选图、聚合或联接。未知意图返回custom_required，不是完成；继续自主设计。退出0也仅证明所选工程门禁，release_ready仍为false，必须读图与核验业务。

## 每份自定义HTML也做

`node scripts/artifact_preflight.cjs --html index.html --out preflight.json --contract contract.json`
需Node和Playwright，可用PLAYWRIGHT_MODULE指定已安装模块。独立无头Edge，不使用桌面鼠标键盘。示例contract：
```json
{"rapidSelectors":["#periodA","#periodB"],"requireControls":true,"settleMs":700}
```
选择真实可逆操作，不用无关按钮替代；没有按钮的作品或select操作，用等价专用探针留下证据，不能谎称已测。可为明确的详情对话框焦点转移设置focusTargets；不能用来掩盖焦点丢失。

默认检查：初始及按钮Enter后的pageerror/console.error、焦点连续、ARIA引用存在、快速反向、初始及运行reduce的CSS/WAAPI状态。退出1表示失败/必测未覆盖，退出2是工具不可用。先修再复跑；如受执行环境限制如实记录，不能只看截图就说通过。重绘SVG保留title/desc和稳定ID，重建可交互节点时恢复同一对象焦点。

## 不在通用门禁里的必须补

默认门禁不覆盖 select/input/链接/动态新控件、数据答案、canvas/rAF真实几何或所有业务状态。若一个原生 select 或 range 的变化确实应带来同一对象数值几何过渡，可额外配置以下可选合同，实际采样一个图元，而不是根据 CSS 动画数量推断 rAF 是否停止：

```json
{"required":["runtime-errors","console-errors"],"stateProbe":{"control":"#period","value":"next","mark":"#bar","attribute":"width","sampleMs":700,"reverseDelayMs":80,"epsilon":0.5}}
```

`control` 和 `mark` 均须只匹配一个元素；`value` 必须不同于初始值，`mark` 的指定数值属性（如 SVG `width`，或 `bbox.x` / `bbox.width`）必须随该次操作可测变化。按图表实际时长设置 `sampleMs` 与 `reverseDelayMs`。探针报告并要求四项：原生控件值变化且保留焦点、采到起点/中间/稳定终点、反向前后几何连续且最终恢复、运动中启用减少动态并在浏览器 change 事件后落到目标并保持。每次采样检查图元及祖先的 display、visibility、opacity 和可布局状态；隐藏、消失、目标/源不变、无中间帧、动画已结束或未收到事件时为 `untested`，不可冒充通过；缺失或歧义的选择器会失败。零宽度仍可为真实数值零，不因其几何为零自动认定为隐藏。

该探针对控件使用程序方式改变 value 并触发 input/change，不等同完整键盘操作；只观察配置的一个数值属性，CSS 检查不保证图元未被遮挡或裁剪，不自动校验业务口径、标签或摘要，也不能证明所有图元和每一帧都正确。`required` 可按实际合同列出需要的旧检查；一旦配置 `stateProbe`，上述四项自动加入必验。确需即时切换的图、无法从数值属性观察的 Canvas、自定义控件及其他交互，继续用专用探针并明确未测范围。可用 `node scripts/test_artifact_preflight.cjs` 复跑健康/故障/空状态/隐藏图元/旧合同样本；可用 `CHART_PREFLIGHT_TEST_DIR` 指定证据目录。

专用探针至少检查业务所需操作/复原及数值、轴、标签同源；可比对象变化取起中终帧、打断和反向，不能仅查CSS声明。首屏reduce不从零尺寸闪入；未变对象和重复当前选择不重播入场。跨单位/不可比对象用即时或分层切换，不强行插值。

主图仍需实看截图：并列对象不靠完全重叠的标记隐藏，紧邻标签可读，必要比较共同可见，结论回答每个要求的期间/对象。修复工程错误不是提高视觉分数的替代。

在首屏、切换后的稳定画面和交付导出中检查绘图区横、纵背景网格线均已关闭。读数用轴边短刻度、零基线和有明确含义的业务参考线。热力矩阵格、数据连接线和分组边界保留。

自读首稿和自定义 HTML 门禁会拒绝检测到的网格。它们检查有明确定义的 SVG 网格元素，以及 `.plot`、`.chart-plot` 或 `[data-plot]` 容器内反复横贯或纵贯绘图区的细线。Canvas、图像、未标识的容器和导出件还要看实物。出现网格时从图表选项或绘图源头关闭，再实开复验。
