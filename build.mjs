// Joins the files of src/ into one page, the game file outpost_base.html.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = path => fs.readFileSync(new URL(`src/${path}`, import.meta.url), 'utf8');

export function build() {
  return read('index.html').replace(/^@include (.+)\n/gm, (line, path) => read(path));
}

if (fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
  fs.writeFileSync(new URL('outpost_base.html', import.meta.url), build());
