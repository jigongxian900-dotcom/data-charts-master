<main class="wrap">
  <header class="mast"><span>美国国债</span><a href="#values">查收益率 ↓</a></header>
  <section class="intro"><p class="time-frame">2024 年 6 月—2025 年 12 月</p><h1>美债走出倒挂</h1><p>2024 年 6 月，2 年期收益率比 10 年期高 <b>{{START_GAP}} 个基点</b>。到 2025 年末，10 年期高出 <b>{{END_GAP}} 个基点</b>。</p></section>
  <section class="curve-section" aria-labelledby="curve-heading">
    <div class="section-head"><h2 id="curve-heading">从 3 个月到 30 年</h2><button id="play-snapshots" type="button" class="js-control">▶ 播放四期</button></div>
    <div class="curve-layout">
      <div class="curve-main">
        <div class="chart-holder">{{GRAPH}}<div class="chart-tooltip" id="chart-tooltip" hidden></div></div>
        <div class="spread-detail" aria-live="polite">
          <span id="curve-change-state"></span>
          <dl><div><dt>交易日</dt><dd id="spot-date">{{DATE}}</dd></div><div><dt>2 年期</dt><dd id="spot-2">{{Y_TWO}}</dd></div><div><dt>10 年期</dt><dd id="spot-10">{{Y_TEN}}</dd></div></dl>
          <span id="spot-spread" class="screen-reader">{{END_BP}} bp</span>
        </div>
        <div class="tenor-detail js-control"><label for="tenor-select">查其他期限</label><select id="tenor-select"><option value="">选择期限</option>{{TENOR_OPTIONS}}</select><dl id="tenor-readings" hidden></dl></div>
      </div>
      <aside class="curve-sidebar">
        <h3>10 年期 − 2 年期</h3>
        <div class="period-buttons" aria-label="选择交易日">{{BUTTONS}}</div>
        <p>四个半年度的最后一个交易日</p>
      </aside>
    </div>
  </section>
  <section class="difference"><div class="difference-intro"><h2>短期利率降得更多</h2><p>3 个月期降了 <strong>{{MONTH_CHANGE}} 个基点</strong>，10 年期只降了 <strong>{{TEN_CHANGE}} 个</strong>。30 年期涨了 <strong>{{THIRTY_CHANGE}} 个基点</strong>。</p><p class="fine">2024 年 6 月 28 日至 2025 年 12 月 31 日</p></div><div class="delta-holder">{{DIFF}}</div></section>
  <section class="value-section" id="values"><div class="section-head"><div><h2>各期限收益率</h2><p>各行折线共用 {{SPARK_RANGE}} 的纵轴。</p></div></div><div class="table-scroll"><table class="rate-ledger"><thead><tr><th scope="col">期限</th>{{COLUMNS}}<th scope="col">四期走势</th></tr></thead><tbody>{{ROWS}}</tbody></table></div></section>
  <footer><p>1 个基点（bp）等于 0.01 个百分点。</p><p>数据来自美国财政部 <a href="{{SOURCE_A}}">2024 年</a> <a href="{{SOURCE_B}}">2025 年</a></p></footer>
</main>
