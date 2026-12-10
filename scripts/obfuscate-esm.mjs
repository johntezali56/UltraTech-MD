import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const modules = createRequire(path.join(process.env.OBFUSCATOR_NODE_MODULES, 'package.json'));
const { minify } = modules('terser');
const lexer = modules('es-module-lexer');
await lexer.init;

const files = [
  'UltraCore/engine.js',
  'UltraCore/handlers/commandHandler.js',
  'UltraCore/handlers/connectionHandler.js',
  'UltraCore/handlers/eventHandler.js',
  'UltraCore/handlers/smsg.js',
  'UltraCore/runtime/ultratech.js',
  'UltraCore/runtime-features/ultratechai.js',
  'UltraCore/runtime-features/toxicai.js',
  'UltraCore/features/ai/ultratechai.js',
];

function moduleShape(source) {
  const [imports, exports] = lexer.parse(source);
  return {
    imports: imports.map(item => item.n ?? (item.d >= 0 ? '<dynamic>' : '<import-meta>')).sort(),
    exports: exports.map(item => item.n).sort(),
    exportedLocals: exports.map(item => item.ln).filter(Boolean),
  };
}

// Validate every target before writing any transformed file.
const pending = [];
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const before = moduleShape(source);
  const result = await minify(source, {
    module: true,
    ecma: 2022,
    compress: { passes: 2, keep_fnames: true, keep_classnames: true },
    mangle: { keep_fnames: true, keep_classnames: true, reserved: before.exportedLocals },
    keep_fnames: true,
    keep_classnames: true,
    format: { comments: /^!/, beautify: false },
  });
  if (!result.code) throw new Error(`Terser produced empty output for ${file}`);
  const after = moduleShape(result.code);
  if (JSON.stringify({ imports: before.imports, exports: before.exports }) !== JSON.stringify({ imports: after.imports, exports: after.exports })) {
    throw new Error(`ESM interface changed in ${file}: ${JSON.stringify({ before: { imports: before.imports, exports: before.exports }, after: { imports: after.imports, exports: after.exports } })}`);
  }
  const check = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: result.code, encoding: 'utf8' });
  if (check.status !== 0) throw new Error(`Syntax check failed for ${file}: ${check.stderr || check.stdout}`);
  pending.push([file, result.code + '\n']);
  console.log(`Validated ESM interface and syntax: ${file}`);
}

for (const [file, code] of pending) fs.writeFileSync(file, code);
console.log(`Successfully minified ${pending.length} ESM files; imports and exports are unchanged.`);