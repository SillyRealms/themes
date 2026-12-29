import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

export const read = path => readFileSync(path, 'utf8');
export const json = data => JSON.stringify(data, null, 2) + '\n';
export const repository = 'https://github.com/SillyRealms/themes';
const catalog = JSON.parse(read('catalog.json'));
export const {version, palettes} = catalog;
const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
assert.match(version, stable);
assert.deepEqual(catalog.themes.map(t => t.id).sort(), readdirSync('themes').sort());

export const themes = catalog.themes.map(({id, palette, tags}) => {
  assert.match(id, /^[a-z][a-z0-9-]{0,63}$/);
  assert.match(palette, /^[a-z][a-z0-9-]*$/);
  assert.ok(Object.hasOwn(palettes, palette));
  const dir = 'themes/' + id;
  assert.deepEqual(readdirSync(dir).sort(), ['manifest.json', 'reading.css', 'theme.css']);
  const manifest = JSON.parse(read(dir + '/manifest.json'));
  assert.equal(manifest.id, id);
  assert.match(manifest.version, stable);
  const css = read(dir + '/theme.css');
  const mode = /^\.theme-(dark|light)\s*\{/m.exec(css)?.[1];
  assert.ok(mode, id + ' must declare its mode');
  return {id, name: manifest.name.en, version: manifest.version, mode, author: manifest.author,
    palette, tags, preview: 'previews/' + id + '.webp', asset: id + '.zip'};
});
