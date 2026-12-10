import { getSettings } from '../database/config.js';
import { commandCategories, commands, commandsReady } from '../handlers/commandHandler.js';

export const MENU_CATEGORY_ORDER = [
  'Community', 'Admin', 'Settings', 'Cognitive', 'Internet', 'System', 'Toolkit',
  'Vault', 'Developer', 'Media', 'Games', 'Sports', 'Automation', 'Adult'
];

export const MENU_CATEGORY_DETAILS = {
  Community: { label: 'Community', emoji: '👥', command: 'groups' },
  Admin: { label: 'Admin', emoji: '🛡️', command: 'owner' },
  Settings: { label: 'Settings', emoji: '⚙️', command: 'configuration' },
  Cognitive: { label: 'Cognitive', emoji: '🧠', command: 'intelligence' },
  Internet: { label: 'Internet', emoji: '🌐', command: 'downloads' },
  System: { label: 'System', emoji: '🖥️', command: 'general' },
  Toolkit: { label: 'Toolkit', emoji: '🛠️', command: 'utilities' },
  Vault: { label: 'Vault', emoji: '🔐', command: 'privacycommands' },
  Developer: { label: 'Developer', emoji: '💻', command: 'developer' },
  Media: { label: 'Media', emoji: '🖼️', command: 'editor' },
  Games: { label: 'Games', emoji: '🎮', command: 'playgames' },
  Sports: { label: 'Sports', emoji: '⚽', command: 'sports' },
  Automation: { label: 'Automation', emoji: '🔄', command: 'reactions' },
  Adult: { label: 'Adult', emoji: '🔞', command: 'adult' }
};

const DEFAULT_MENU_FONT = 'boldserif';
const MENU_FONTS = {
  boldserif: { name: 'Bold Serif', upper: 0x1D400, lower: 0x1D41A },
  italicserif: { name: 'Italic Serif', upper: 0x1D434, lower: 0x1D44E, exceptions: { h: 'ℎ' } },
  bolditalic: { name: 'Bold Italic', upper: 0x1D468, lower: 0x1D482 },
  gothicbold: { name: 'Gothic Bold', upper: 0x1D56C, lower: 0x1D586 },
  negativecircle: { name: 'Negative Circle', negative: true },
  fullwidth: { name: 'Fullwidth', upper: 0xFF21, lower: 0xFF41 },
  subscript: { name: 'Subscript', map: { a:'ₐ',e:'ₑ',h:'ₕ',i:'ᵢ',j:'ⱼ',k:'ₖ',l:'ₗ',m:'ₘ',n:'ₙ',o:'ₒ',p:'ₚ',r:'ᵣ',s:'ₛ',t:'ₜ',u:'ᵤ',v:'ᵥ',x:'ₓ',c:'꜀',A:'ₐ',E:'ₑ',H:'ₕ',I:'ᵢ',J:'ⱼ',K:'ₖ',L:'ₗ',M:'ₘ',N:'ₙ',O:'ₒ',P:'ₚ',R:'ᵣ',S:'ₛ',T:'ₜ',U:'ᵤ',V:'ᵥ',X:'ₓ' } },
  gothicframe: { name: 'Gothic Frame', upper: 0x1D504, lower: 0x1D51E, frame: 'gothic', exceptions: { C:'ℭ',H:'ℌ',I:'ℑ',R:'ℜ',Z:'ℨ',e:'ℯ',i:'ⅈ',j:'ⅉ' } },
  starframe: { name: 'Star Frame', frame: 'star' },
  minimal: { name: 'Minimal', lowerOnly: true }
};
const NEGATIVE_CIRCLE = Object.fromEntries([...`ABCDEFGHIJKLMNOPQRSTUVWXYZ`].map((letter, i) => [letter, String.fromCodePoint(0x1F170 + i)]));
export function transformMenuText(value, fontKey) {
  const key = MENU_FONTS[fontKey] ? fontKey : DEFAULT_MENU_FONT;
  const font = MENU_FONTS[key], text = String(value ?? '');
  if (key === 'minimal') return text.toLowerCase();
  if (font.frame === 'star') return `✦ ${text} ✦`;
  const converted = [...text].map(char => {
    if (font.negative) return NEGATIVE_CIRCLE[char.toUpperCase()] || char;
    if (font.map?.[char]) return font.map[char];
    if (font.exceptions?.[char]) return font.exceptions[char];
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90 && font.upper) {
      const index = code - 65;
      const reserved = font.frame === 'gothic' ? ['C', 'H', 'I', 'R', 'Z'].filter(letter => letter.charCodeAt(0) < code).length : 0;
      return String.fromCodePoint(font.upper + index - reserved);
    }
    if (code >= 97 && code <= 122 && font.lower) return String.fromCodePoint(font.lower + code - 97);
    if (key === 'fullwidth' && char === '-') return '－';
    return char;
  }).join('');
  return font.frame === 'gothic' ? `《${converted}》` : converted;
}
export async function getMenuFont() {
  const settings = await getSettings();
  const key = String(settings.menuTheme || DEFAULT_MENU_FONT).toLowerCase();
  return { key: MENU_FONTS[key] ? key : DEFAULT_MENU_FONT, name: MENU_FONTS[MENU_FONTS[key] ? key : DEFAULT_MENU_FONT].name };
}
export async function formatMenuLabel(value) { const font = await getMenuFont(); return transformMenuText(value, font.key); }
export async function getMenuTheme() { const font = await getMenuFont(); return { key: font.key, name: font.name, emoji: '✦' }; }
export async function getCommandCategories() {
  await commandsReady;

  // Legacy plugin wrappers retain their original menu category names.
  // Merge those buckets into the modern category so commands are counted once
  // and category menus never silently omit newly added plugins.
  const legacyCategoryAliases = {
    'Games Menu': 'Games',
    'Sports Menu': 'Sports',
    'Adult Menu': 'Adult'
  };
  const merged = Object.fromEntries(MENU_CATEGORY_ORDER.map(key => [key, [...(commandCategories[key] || [])]]));
  for (const [legacyKey, targetKey] of Object.entries(legacyCategoryAliases)) {
    if (!merged[targetKey]) continue;
    merged[targetKey].push(...(commandCategories[legacyKey] || []));
  }

  const categories = MENU_CATEGORY_ORDER
    .map(key => ({
      key,
      name: MENU_CATEGORY_DETAILS[key].label,
      emoji: MENU_CATEGORY_DETAILS[key].emoji,
      menuCommand: MENU_CATEGORY_DETAILS[key].command,
      commands: [...new Set(merged[key] || [])].sort((a, b) => a.localeCompare(b))
    }))
    .filter(category => category.commands.length);

  // Preserve unrelated legacy categories for older plugins.
  const consumedLegacyKeys = new Set(Object.keys(legacyCategoryAliases));
  const legacyKeys = Object.keys(commandCategories).filter(key =>
    !MENU_CATEGORY_ORDER.includes(key) && !consumedLegacyKeys.has(key)
  );
  for (const key of legacyKeys) {
    categories.push({
      key,
      name: key.replace(/\s+Menu$/i, '').toUpperCase(),
      emoji: '•',
      menuCommand: '',
      commands: [...new Set(commandCategories[key] || [])].sort((a, b) => a.localeCompare(b))
    });
  }

  return { categories, total: Object.keys(commands).length };
}
 
const ADULT_MENU_EXTRA_COMMANDS = [
  'ass', 'boobs', 'hentai', 'xvideos', 'googleimg', 'bingimg', 'pinsearch',
  'pornpics', 'imagefap', 'erome', 'sexcom', 'redgifs', 'pornhub',
  'redtube', 'youporn', 'xhamster'
];

export async function getAdultMenuCommands() {
  const { categories } = await getCommandCategories();
  const registered = categories.find(category => category.key === 'Adult')?.commands || [];
  return [...new Set([...registered, ...ADULT_MENU_EXTRA_COMMANDS])]
    .sort((a, b) => a.localeCompare(b));
}

export const MENU_STYLES = [
  { id: 1, name: 'Ultra Clean', bullet: '◆', header: '┌─「', headerEnd: '」', footer: '└────────────' },
  { id: 2, name: 'Minimal', bullet: '›', header: '╭─', headerEnd: '─╮', footer: '╰────────────' },
  { id: 3, name: 'Classic', bullet: '•', header: '╭─「', headerEnd: '」', footer: '╰────────────' },
  { id: 4, name: 'Diamond', bullet: '◇', header: '┏━「', headerEnd: '」', footer: '┗━━━━━━━━━━' },
  { id: 5, name: 'Neon', bullet: '✦', header: '『', headerEnd: '』', footer: '』' },
  { id: 6, name: 'Arrow', bullet: '➤', header: '╭──', headerEnd: '──╮', footer: '╰──────────' },
  { id: 7, name: 'Square', bullet: '▪', header: '┌──', headerEnd: '──┐', footer: '└──────────' },
  { id: 8, name: 'Circle', bullet: '●', header: '╭──', headerEnd: '──╮', footer: '╰──────────' },
  { id: 9, name: 'Star', bullet: '★', header: '★「', headerEnd: '」★', footer: '★────────★' },
  { id: 10, name: 'Wave', bullet: '»', header: '〜「', headerEnd: '」〜', footer: '〜────────〜' },
  { id: 11, name: 'Chain', bullet: '⛓', header: '╭•─⛓', headerEnd: '⛓─•╮', footer: '╰•─⛓━━━━━━━━━━⛓─•╯' },
  { id: 12, name: 'Emerald Frame', bullet: '◆', header: '╭━━━〔', headerEnd: '〕━━━╮', footer: '╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯' }
];

export async function getMenuStyle() {
  const settings = await getSettings();
  const id = Number(settings.menuStyle || 12);
  return MENU_STYLES.find(style => style.id === id) || MENU_STYLES[0];
}

export async function formatCommandList(commands, options = {}) {
  const style = await getMenuStyle();
  const font = await getMenuFont();
  const { prefix = '' } = options;
  const lines = (commands || []).map(command => {
    const name = transformMenuText(command, font.key);
    return `│ ${style.bullet} ${prefix}${name}`;
  });
  return lines.join('\n');
}


// Shared wrapper so every category menu uses the active .menustyle consistently.
export async function formatMenuTitle(title) {
  const style = await getMenuStyle();
  return `${style.header} ${String(title ?? '').trim()} ${style.headerEnd || ''}`.trimEnd();
}
export async function formatMenuHeader(title, prefix = '') {
  return `${await formatMenuTitle(title)}\n│ Prefix: ${prefix || 'None'}\n│\n`;
}
export async function formatMenuFooter() {
  const style = await getMenuStyle();
  return style.footer;
}
