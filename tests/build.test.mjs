// Tests of the build: outpost_base.html is the current build of src/, and each file of src/ is in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { extname } from 'node:path';
import { build } from '../build.mjs';

const SRC = new URL('../src/', import.meta.url);

test('outpost_base.html is the current build of src/', () => {
  const page = fs.readFileSync(new URL('../outpost_base.html', import.meta.url), 'utf8');
  // assert.equal would print the whole page
  assert.ok(build() === page, 'move each edit of outpost_base.html into src/, then run: node build.mjs');
});

test('each file in src/ has one @include line in src/index.html', () => {
  const files = fs.readdirSync(SRC, { recursive: true }).map(name => name.replaceAll('\\', '/')).filter(name => extname(name) && name !== 'index.html');
  const included = [...fs.readFileSync(new URL('index.html', SRC), 'utf8').matchAll(/^@include (.+)$/gm)].map(match => match[1]);
  assert.deepEqual(included.toSorted(), files.toSorted());
});
