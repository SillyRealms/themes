import {mkdtempSync, rmSync, chmodSync, utimesSync, writeFileSync, readFileSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {json, palettes, read, themes, version} from './catalog.mjs';

const hash = file => createHash('sha256').update(readFileSync('dist/' + file)).digest('hex');
function notice({palette}) {
  const {source, license} = palettes[palette];
  const upstream = read('licenses/' + palette + '.txt');
  const own = read('LICENSE');
  const lines = [
    'SillyRealms adaptation • UI surfaces, contrast and narrative typography',
    'Copyright 2026 SillyRealms contributors. Licensed under Apache-2.0.',
    'Palette adapted from ' + source + ' (' + license + ')', upstream
  ];
  if (upstream !== own) lines.push(own);
  return '/*\n' + lines.join('\n').replaceAll('*/', '* /') + '\n*/\n';
}

function pack(theme) {
  const dir = mkdtempSync(join(tmpdir(), 'sr-theme-'));
  try {
    const files = ['manifest.json', 'theme.css', 'reading.css'];
    for (const file of files) {
      const path = join(dir, file);
      const source = read('themes/' + theme.id + '/' + file);
      writeFileSync(path, (file === 'theme.css' ? notice(theme) : '') + source);
      chmodSync(path, 0o644);
      utimesSync(path, 946684800, 946684800);
    }
    // Store only the three files accepted by SR, in a fixed order with UTC timestamps.
    execFileSync('zip', ['-X', '-0', '-q', 'theme.zip', ...files],
      {cwd: dir, env: {...process.env, TZ: 'UTC', COPYFILE_DISABLE: '1'}});
    writeFileSync(resolve('dist', theme.asset), readFileSync(join(dir, 'theme.zip')));
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
  return {...theme, sha256: hash(theme.asset)};
}

rmSync('dist', {recursive: true, force: true});
mkdirSync('dist');
const items = themes.map(pack);
writeFileSync('dist/themes.json', json({version, themes: items}));
const assets = [...items.map(t => t.asset), 'themes.json'].sort();
writeFileSync('dist/SHA256SUMS', assets.map(file => hash(file) + '  ' + file + '\n').join(''));
console.log('Built ' + items.length + ' themes for v' + version);
