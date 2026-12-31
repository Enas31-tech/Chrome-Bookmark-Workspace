import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';

const root = path.resolve('extension');
const read = name => readFileSync(path.join(root, name), 'utf8');
const manifest = JSON.parse(read('manifest.json'));
assert.equal(manifest.manifest_version, 3);
assert.match(manifest.version, /^\d+(\.\d+){1,3}$/);
for (const source of readdirSync(root).filter(name => name.endsWith('.js'))) {
  execFileSync(process.execPath, ['--check', path.join(root, source)], { stdio: 'inherit' });
}
const entry = manifest.chrome_url_overrides.newtab;
assert.ok(existsSync(path.join(root, entry)), 'New tab entry missing');
const entryHtml = read(entry);
const title = entryHtml.match(/<title>([^<]*)<\/title>/i)?.[1];
const description = entryHtml.match(/<meta\b[^>]*content="([^"]*)"[^>]*name="description"[^>]*>/i)?.[1];
assert.ok(title?.includes('V'+manifest.version), 'New tab title version must match manifest');
assert.ok(description?.includes('V'+manifest.version), 'New tab description version must match manifest');
for (const icon of Object.values(manifest.icons)) assert.ok(existsSync(path.join(root, icon)), icon);
for (const [, file] of read(entry).matchAll(/<(?:script|link)\b[^>]*?(?:src|href)=["']([^"']+)["']/g)) {
  if (!/^(?:https?:|data:)/i.test(file)) assert.ok(existsSync(path.join(root, file)), file);
}
const appMatch = read('google-apps44.js').match(/const apps=(\[.*?\]);/s);
assert.ok(appMatch, 'Google service list missing');
const apps = JSON.parse(appMatch[1]);
assert.equal(apps.length, 32);
assert.equal(new Set(apps.map(a => a[2])).size, 32);
assert.equal(new Set(apps.map(a => a[3])).size, 32);
for (const [, , url, icon] of apps) {
  assert.equal(new URL(url).protocol, 'https:');
  assert.match(icon, /^[a-z]+$/);
}
assert.equal(existsSync(path.join(root, 'google-icons')), false);
assert.equal(existsSync(path.join(root, 'google-apps.js')), false);
assert.doesNotMatch(read('google-apps44.js'), /google-icons|createElement\('img'\)/);
assert.deepEqual(readdirSync(path.join(root, 'icons')).sort(), ['icon128.png','icon16.png','icon48.png']);
const seed = JSON.parse(read('seed.json'));
assert.equal(seed.length, 3, 'Public seed must remain the three public samples');
console.log('Extension static validation passed:', manifest.version, '32 service links, 3 public samples.');
