'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const [file, output, selector, captions] = process.argv.slice(2);
  if (!file || !output) throw Error('Usage: node capture_primary_figure.cjs report.html figure.png [css-selector]');
  const options = {headless: true};
  if (process.env.JEE_BROWSER_PATH) options.executablePath = process.env.JEE_BROWSER_PATH;
  else if (process.platform === 'win32') options.channel = 'chrome';
  const browser = await chromium.launch(options);
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve(file)).href);
    await page.evaluate(()=>document.fonts.ready);
    const figure = page.locator(selector || '.lead-plate .ed-figure:visible, .ed-figure:visible, figure:visible').first();
    await figure.waitFor({timeout:3000});
    await figure.scrollIntoViewIfNeeded();
    await figure.evaluate((node, keepMetricTitles)=>{
      const hidden = keepMetricTitles ? '.figure-note,.chart-note' : 'figcaption h1,figcaption h2,figcaption h3,.figure-note,.chart-note';
      for(const caption of node.querySelectorAll(hidden)){
        caption.style.visibility='hidden';
      }
    }, captions === 'keep-metric-titles');
    fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
    await figure.screenshot({path:output});
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
