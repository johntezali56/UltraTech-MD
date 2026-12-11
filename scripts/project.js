import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const check = (condition, message) => condition ? null : errors.push(message);

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
check(pkg.version === '1.4.4', `Expected package version 1.4.4, found ${pkg.version}`);
check(String(pkg.engines?.node || '').includes('22.5'), 'Node engine must require 22.5+ for the built-in SQLite auth store.');
for (const file of ['index.js', 'bootstrap.js', 'UltraCore/engine.js']) {
  check(fs.existsSync(path.join(root, file)), `Missing startup file: ${file}`);
}

const commandRoot = path.join(root, 'UltraCore', 'commands');
const requiredDirs = [
  'Community', 'Admin/bot', 'Admin/owner', 'Admin/dev', 'Settings', 'Cognitive',
  'Internet', 'System', 'Toolkit', 'Vault', 'Developer', 'Media', 'Games', 'Automation', 'Adult'
];
for (const dir of requiredDirs) check(fs.existsSync(path.join(commandRoot, dir)), `Missing command category: ${dir}`);
for (const file of ['dev.js', 'shell.js', 'eval.js', 'devpanel.js']) {
  check(fs.existsSync(path.join(commandRoot, 'Admin/dev', file)), `Missing Admin/dev/${file}`);
}

const wrapperFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.js')) wrapperFiles.push(full);
  }
}
walk(commandRoot);
check(wrapperFiles.length > 0, 'No active command wrappers found.');
const orderPath = path.join(root, 'UltraCore', 'commands-order.json');
let order = [];
try { order = JSON.parse(fs.readFileSync(orderPath, 'utf8')); }
catch { errors.push('commands-order.json is missing or invalid JSON.'); }
check(order.length === wrapperFiles.length, `Command order manifest has ${order.length} entries for ${wrapperFiles.length} wrappers.`);

for (const wrapper of wrapperFiles) {
  const source = fs.readFileSync(wrapper, 'utf8');
  const match = source.match(/from\s+["']([^"']+)["']/);
  if (!match) {
    check(/export\\s+default\\s+(?:\\{|async\\b|function\\b)/.test(source), `Command module has no default export: ${path.relative(root, wrapper)}`);
    const directRelative = path.relative(commandRoot, wrapper).split(path.sep).join('/');
    check(order.includes(directRelative), `Command module missing from order manifest: ${directRelative}`);
    continue;
  }
  const target = path.resolve(path.dirname(wrapper), match[1]);
  check(fs.existsSync(target), `Broken command wrapper target: ${path.relative(root, wrapper)} -> ${match[1]}`);
  const relative = path.relative(commandRoot, wrapper).split(path.sep).join('/');
  check(order.includes(relative), `Command wrapper missing from order manifest: ${relative}`);
}

// Validate relative imports throughout the source tree, including dynamically imported modules.
const jsFiles = [];
function walkJs(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full);
    else if (entry.isFile() && entry.name.endsWith('.js')) jsFiles.push(full);
  }
}
walkJs(path.join(root, 'UltraCore'));
const importPatterns = [/(?:from\s*|import\s*)["'](\.{1,2}\/[^"']+)["']/g, /import\s*\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g];
function resolves(specifier, base) {
  const candidate = path.resolve(base, specifier);
  return [candidate, `${candidate}.js`, `${candidate}.json`, path.join(candidate, 'index.js')].some(p => fs.existsSync(p));
}
for (const file of jsFiles) {
  const content = fs.readFileSync(file, 'utf8');
  for (const pattern of importPatterns) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(content))) {
      if (!resolves(match[1], path.dirname(file))) {
        errors.push(`Unresolved relative import in ${path.relative(root, file)}: ${match[1]}`);
      }
    }
  }
}

for (const image of ['ultramd.jpg', 'ultratech.jpg']) {
  const imagePath = path.join(root, 'UltraCore', image);
  if (!fs.existsSync(imagePath)) { errors.push(`Missing image asset: UltraCore/${image}`); continue; }
  try {
    const fd = fs.openSync(imagePath, 'r');
    const header = Buffer.alloc(3);
    fs.readSync(fd, header, 0, 3, 0);
    fs.closeSync(fd);
    if (header[0] !== 0xff || header[1] !== 0xd8 || header[2] !== 0xff) errors.push(`Invalid JPEG header: UltraCore/${image}`);
  } catch (error) { errors.push(`Unreadable image asset ${image}: ${error.message}`); }
}

const handler = fs.readFileSync(path.join(root, 'UltraCore', 'handlers', 'commandHandler.js'), 'utf8');
check(handler.includes("path.join(__dirname, '..', 'commands')"), 'Command loader is not pointed at UltraCore/commands.');
check(handler.includes('function collectFiles(directory)'), 'Command loader does not recursively discover nested categories.');
check(handler.includes('const featureCategories ='), 'Command loader does not additively register feature-folder commands.');
const updateFeature = fs.readFileSync(path.join(root, 'UltraCore', 'features', 'owner', 'update.js'), 'utf8');
check(updateFeature.includes("path.join(process.cwd(), 'UltraCore', 'ultramd.jpg')") && updateFeature.includes('buttons.setMedia({ headerType: 4, imageMessage: preparedImage.imageMessage })'), 'Update buttons do not use the branded UltraTech thumbnail.');
const aliveFeature = fs.readFileSync(path.join(root, 'UltraCore', 'features', 'general', 'alive.js'), 'utf8');
check(aliveFeature.includes('createAliveApp') && aliveFeature.includes('sendHtmlView(sock, m.chat, html'), '.alive does not send the interactive HTML mini-app.');
const style = fs.readFileSync(path.join(root, 'UltraCore', 'features', 'general', 'menustyle.js'), 'utf8');
check(!/aliases:\s*\[[^\]]*menutheme/i.test(style), '.menustyle must not alias .menutheme.');
check(style.includes('menuStyle || 12'), 'Emerald Frame must be the default menu layout.');
check(fs.existsSync(path.join(root, 'UltraCore', 'commands', 'System', 'menutheme.js')), 'Independent .menutheme command is not active.');
const engine = fs.readFileSync(path.join(root, 'UltraCore', 'engine.js'), 'utf8');
check(engine.includes('sqliteDatabaseExists') && engine.includes('migrateFromFolder: sessionName'), 'SQLite one-time migration gate is missing.');
check(!engine.includes('fs.rmSync(sessionName, { recursive: true, force: true })'), 'Engine still deletes the complete Session directory.');

console.log(`UltraTech-MD ${pkg.version} project validation`);
console.log(`Command wrappers: ${wrapperFiles.length}`);
console.log(`Source JavaScript files inspected: ${jsFiles.length}`);
console.log(`Image assets checked: 2`);
console.log(`Errors: ${errors.length}`);
if (warnings.length) console.log(`Warnings: ${warnings.length}`);
for (const error of errors) console.error(`FAIL: ${error}`);
if (errors.length) process.exitCode = 1;
else console.log('PASS: structural, relative-import, command-loader, menu separation, and image checks passed.');
