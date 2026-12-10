import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { init, parse } from 'es-module-lexer';

const modules = createRequire(path.join(process.env.OBFUSCATOR_NODE_MODULES, 'package.json'));
const JavaScriptObfuscator = modules('javascript-obfuscator');
await init;

const root = process.cwd();
const targets = ['index.js', 'bootstrap.js', 'UltraCore'];
const files = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(fullPath);
  }
}

for (const target of targets) {
  const fullPath = path.join(root, target);
  if (!fs.existsSync(fullPath)) throw new Error(`Required source path is missing: ${target}`);
  if (fs.statSync(fullPath).isDirectory()) walk(fullPath);
  else files.push(fullPath);
}

files.sort();

function moduleShape(source) {
  const [imports, exports] = parse(source);
  return {
    staticImports: imports.filter(item => item.d === -1).map(item => item.n).sort(),
    dynamicImportCount: imports.filter(item => item.d >= 0).length,
    importMetaCount: imports.filter(item => item.d === -2).length,
    exports: exports.map(item => item.n).sort(),
    exportedLocals: exports.map(item => item.ln).filter(Boolean),
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\  return {
    staticImports: imports.filter(item => item.d === -1).map(item => item.n).sort(),
    dynamicImportCount: imports.filter(item => item.d >= 0).length,
    importMetaCount: imports.filter(item => item.d === -2).length,
    exports: exports.map(item => item.n).sort(),
  };
}

const reservedNames = new Set();
const pending = [];');
}

const pending = [];
let originalBytes = 0;
let obfuscatedBytes = 0;

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const before = moduleShape(source);
  const reservedNames = before.exportedLocals.map(name => `^${escapeRegExp(name)}import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { init, parse } from 'es-module-lexer';

const modules = createRequire(path.join(process.env.OBFUSCATOR_NODE_MODULES, 'package.json'));
const JavaScriptObfuscator = modules('javascript-obfuscator');
await init;

const root = process.cwd();
const targets = ['index.js', 'bootstrap.js', 'UltraCore'];
const files = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(fullPath);
  }
}

for (const target of targets) {
  const fullPath = path.join(root, target);
  if (!fs.existsSync(fullPath)) throw new Error(`Required source path is missing: ${target}`);
  if (fs.statSync(fullPath).isDirectory()) walk(fullPath);
  else files.push(fullPath);
}

files.sort();

function moduleShape(source) {
  const [imports, exports] = parse(source);
  return {
    staticImports: imports.filter(item => item.d === -1).map(item => item.n).sort(),
    dynamicImportCount: imports.filter(item => item.d >= 0).length,
    importMetaCount: imports.filter(item => item.d === -2).length,
    exports: exports.map(item => item.n).sort(),
    exportedLocals: exports.map(item => item.ln).filter(Boolean),
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\  return {
    staticImports: imports.filter(item => item.d === -1).map(item => item.n).sort(),
    dynamicImportCount: imports.filter(item => item.d >= 0).length,
    importMetaCount: imports.filter(item => item.d === -2).length,
    exports: exports.map(item => item.n).sort(),
  };
}

const reservedNames = new Set();
const pending = [];');
}

const pending = [];
let originalBytes = 0;
let obfuscatedBytes = 0;

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
);
  const result = JavaScriptObfuscator.obfuscate(source, {
    compact: true,
    simplify: true,
    target: 'node',
    sourceType: 'module',
    renameGlobals: false,
    renameProperties: false,
    transformObjectKeys: false,
    identifierNamesGenerator: 'hexadecimal',
    stringArray: true,
    stringArrayEncoding: ['base64'],
    stringArrayThreshold: 0.75,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayIndexShift: true,
    stringArrayWrappersCount: 1,
    stringArrayWrappersType: 'function',
    stringArrayWrappersChainedCalls: true,
    stringArrayCallsTransform: true,
    stringArrayCallsTransformThreshold: 0.5,
    stringArrayIndexesType: ['hexadecimal-number'],
    controlFlowFlattening: false,
    deadCodeInjection: false,
    selfDefending: false,
    debugProtection: false,
    disableConsoleOutput: false,
    unicodeEscapeSequence: false,
    ignoreImports: true,
    reservedNames,
  });

  const code = result.getObfuscatedCode();
  if (!code || !code.trim()) throw new Error(`Obfuscator produced empty output for ${path.relative(root, file)}`);

  const after = moduleShape(code);
  const beforeInterface = { staticImports: before.staticImports, dynamicImportCount: before.dynamicImportCount, importMetaCount: before.importMetaCount, exports: before.exports };
  const afterInterface = { staticImports: after.staticImports, dynamicImportCount: after.dynamicImportCount, importMetaCount: after.importMetaCount, exports: after.exports };
  if (JSON.stringify(beforeInterface) !== JSON.stringify(afterInterface)) {
    throw new Error(`ESM interface changed in ${path.relative(root, file)}: ${JSON.stringify({ before: beforeInterface, after: afterInterface })}`);
  }

  pending.push([file, code.endsWith('\n') ? code : code + '\n']);
  originalBytes += Buffer.byteLength(source);
  obfuscatedBytes += Buffer.byteLength(code);
  console.log(`Validated module interface: ${path.relative(root, file)}`);
}

for (const [file, code] of pending) fs.writeFileSync(file, code);

console.log(`String-array obfuscation completed for ${pending.length} JavaScript files.`);
console.log(`Source bytes: ${originalBytes}; obfuscated bytes: ${obfuscatedBytes}.`);
console.log('Static/dynamic import sources and exported names were preserved.');
