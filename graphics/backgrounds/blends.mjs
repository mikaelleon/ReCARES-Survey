// Layered blends of earlier variations: the lobes, faded, behind the route. Kept as the backup background.
// node graphics/backgrounds/blends.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (d, theme) => fs.readFileSync(path.join(HERE, d, theme + '.svg'), 'utf8').trim();
const inner = (s) => s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'));
// Two files share gradient names (g, a, o), so the lower layer's ids get a prefix.
const prefix = (s, p) => s.replace(/id="([^"]+)"/g, 'id="' + p + '$1"').replace(/url\(#([^)]+)\)/g, 'url(#' + p + '$1)');
const ground = /<rect (?:x="0" y="0" )?width="5414" height="844" fill="url\(#(?:g|gd)\)"\/>/;

for (const [out, top, fade] of [['b12-route-lobes', 'v1-route', 0.42]]) {
  for (const theme of ['light', 'dark']) {
    const lobes = prefix(inner(read('v2-lobes', theme)), 'L-');
    const wash = theme === 'light' ? '#d6dfd2' : '#22382b';
    let over = inner(read(top, theme));
    if (!ground.test(over)) throw new Error('ground not found in ' + top);
    over = over.replace(ground, '');
    fs.writeFileSync(path.join(HERE, out, theme + '.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5414 844" width="5414" height="844">' +
      lobes + '<rect width="5414" height="844" fill="' + wash + '" opacity="' + (1 - fade) + '"/>' + over + '</svg>\n');
  }
}
console.log('wrote blends');
