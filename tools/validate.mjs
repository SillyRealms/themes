import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {themes, version, read} from './catalog.mjs';

// Resolve the public validator from a built, independent SR checkout.
const sr = createRequire(resolve(process.argv[2], 'package.json'));
const {checkThemePackage} = await import(pathToFileURL(sr.resolve('@sillyrealms/server/resources')));
const catalog = JSON.parse(read('dist/themes.json'));
assert.equal(catalog.version, version);
assert.equal(catalog.themes.length, themes.length);
for (const item of themes) {
  const {id, mode, version, pack} = await checkThemePackage(readFileSync('dist/' + item.asset));
  assert.deepEqual({id, mode, version}, {id: item.id, mode: item.mode, version: item.version});
  assert.equal(pack.manifest, read('themes/' + id + '/manifest.json'));
  assert.ok(pack.css.endsWith(read('themes/' + id + '/theme.css')));
  assert.ok(pack.css.includes(read('licenses/' + item.palette + '.txt')));
  assert.equal(Buffer.from(pack.reading).toString(), read('themes/' + id + '/reading.css'));
  console.log('Validated', id);
}
