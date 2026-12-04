'use strict';

// Check the agent's entry and dispatch pages rather than walking the whole gallery.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pages = ['README.md', 'SKILL.md', 'references/production-routes.md', 'references/chart-choice.md', 'references/chart-catalog.md', 'references/first-draft.md', 'references/diagram-atlas.md'];
const errors = [];
let checked = 0;
for (const file of pages) {
  const here = path.join(root, file);
  const content = fs.readFileSync(here, 'utf8');
  for (const match of content.matchAll(/\[[^\]\n]*\]\(([^()\n]+)\)/g)) {
    const [relative, anchor] = match[1].split('#');
    if (/^\w+:/.test(relative)) continue;
    const target = relative ? path.resolve(path.dirname(here), relative) : here;
    // Optional companion skills are independently installed on other machines.
    if (!target.startsWith(root + path.sep) && !fs.existsSync(path.dirname(target))) continue;
    checked++;
    if (!fs.existsSync(target)) {
      errors.push(file + ' → ' + match[1]);
    } else if (anchor && target.endsWith('.md')) {
      const headings = [...fs.readFileSync(target,'utf8').matchAll(/^#{1,6}\s+(.+?)\s*$/gm)]
        .map(h => h[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s+/g,'-'));
      if (!headings.includes(decodeURIComponent(anchor))) errors.push(file + ' → ' + match[1]);
    }
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(pages.length + ' entry pages, ' + checked + ' local destinations verified.');
}
