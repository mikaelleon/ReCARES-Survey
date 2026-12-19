// Runs every test file in one folder. `node --test` globs and folder arguments differ between Node versions.
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');

const dir = process.argv[2];
const files = readdirSync(dir)
  .filter((name) => /\.test\.(c|m)?js$/.test(name))
  .map((name) => join(dir, name));
process.exit(spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' }).status ?? 1);
