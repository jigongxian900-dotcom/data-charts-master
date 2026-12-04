'use strict';

const library = require('../references/open-inspiration.json');

const sourceLimit = 256 * 1024;
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function describe(pattern) {
  const {project, keywords, source_url, format, ...guidance} = pattern;
  return {
    ...guidance,
    source: {...library.projects[project], url: source_url, format}
  };
}

function find(question) {
  const input = normalize(question);
  return library.patterns.flatMap(pattern => {
    if (normalize(pattern.id) === input) return [{pattern, score: Infinity}];
    const matched = pattern.keywords.filter(keyword => input.includes(normalize(keyword)));
    if (!matched.length) return [];
    const score = matched.reduce((sum, keyword) => sum + normalize(keyword).length, 0);
    return [{pattern, score}];
  }).sort((a, b) => b.score - a.score).slice(0, 3).map(({pattern}) => describe(pattern));
}

async function readSource(source) {
  const url = new URL(source.url);
  if (url.protocol !== 'https:' || url.host !== 'raw.githubusercontent.com' ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('Only registered public source files on raw.githubusercontent.com can be fetched');
  }
  const response = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  if (response.headers.get('content-type')?.includes('text/html')) {
    await response.body?.cancel();
    throw new Error('Expected a source file, got HTML');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > sourceLimit) throw new Error('Source file exceeds 256 KiB');
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks).toString('utf8');
  if (!body.trim()) throw new Error('Empty source file');
  if (source.format === 'json') JSON.parse(body);
  return body;
}

function print(value, exitCode = 0) {
  process.stdout.write(JSON.stringify(value, null, 2) + '\n');
  process.exitCode = exitCode;
}

async function main([command, ...args]) {
  const input = args.join(' ').trim();
  if (command === 'list' && !input) {
    return print({matches: library.patterns.map(describe)});
  }
  if (command === 'find' && input) {
    const matches = find(input);
    return print({question: input, matches});
  }
  if (['get', 'fetch'].includes(command) && input) {
    const pattern = library.patterns.find(entry => entry.id === input);
    if (!pattern) return print({ok: false, error: 'Unknown pattern: ' + input}, 1);
    const info = describe(pattern);
    if (command === 'get') return print(info);
    try {
      const body = await readSource(info.source);
      return print({ok: true, ...info, body});
    } catch (error) {
      return print({
        ok: false,
        ...info,
        error: error.cause?.code || error.message,
        next: 'Read source.url with an available web reader or apply the local recipe offline.'
      }, 2);
    }
  }
  return print({usage: ['list', 'find "<制作问题>"', 'get <id>', 'fetch <id>']}, 1);
}

main(process.argv.slice(2)).catch(error => print({ok: false, error: error.message}, 1));
