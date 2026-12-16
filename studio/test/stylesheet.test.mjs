import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('the published stylesheet is self-contained',async()=>{
 const css=await readFile(new URL('../dist/studio.css',import.meta.url),'utf8');
 const urls=[...css.matchAll(/url\(\s*["']?([^"')]*)/g)].map(([,url])=>url);
 assert.ok(urls.some(url=>url.startsWith('data:font/woff2')),'Studio embeds its font faces');
 assert.deepEqual(urls.filter(url=>!url.startsWith('data:')&&!url.startsWith('#')),[],'Studio styles reference no file outside the stylesheet');
});
