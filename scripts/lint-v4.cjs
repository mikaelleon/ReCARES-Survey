// Lint the generated v4 instrument with the same checks the builder runs before publishing.
const ts = require('typescript'), fs = require('fs'), path = require('path'), Module = require('module');
const root = path.resolve(__dirname, '..');
const orig = Module._resolveFilename;
Module._resolveFilename = function (r, ...a) {
  if (r.startsWith('@/')) { const b = path.join(root, r.slice(2)); for (const e of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(b + e)) return b + e; }
  return orig.call(this, r, ...a);
};
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true, resolveJsonModule: true } }).outputText, f);
const { lintInstrument } = require(path.join(root, 'survey/lint.ts'));
const inst = JSON.parse(fs.readFileSync(path.join(root, 'survey/instrumentV4.json'), 'utf8'));
const issues = lintInstrument(inst);
for (const i of issues) console.log(i.level.toUpperCase(), i.target || '', i.message);
console.log(`errors ${issues.filter((i) => i.level === 'error').length}, warnings ${issues.filter((i) => i.level === 'warning').length}`);
