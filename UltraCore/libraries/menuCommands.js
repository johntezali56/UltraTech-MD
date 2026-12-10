import { getSettings } from '../database/config.js';
import { commandCategories, commandsReady } from '../handlers/commandHandler.js';

export const MENU_CATEGORY_ORDER = [
  'Community', 'Admin', 'Settings', 'Cognitive', 'Internet', 'System', 'Toolkit',
  'Vault', 'Developer', 'Media', 'Games', 'Automation', 'Adult'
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
  Automation: { label: 'Automation', emoji: '🔄', command: 'reactions' },
  Adult: { label: 'Adult', emoji: '🔞', command: 'adult' }
};

const MENU_THEMES = {
  emerald: { name: 'Emerald', emoji: '💚', top: '╭━━━〔', bottom: '╰━━━━━━━━━━━━━━━━━━━━╯', divider: '━━━━━━━━━━━━━━━━━━━━' },
  ocean: { name: 'Ocean', emoji: '💠', top: '╭━━━〔', bottom: '╰━━━━━━━━━━━━━━━━━━━━╯', divider: '━━━━━━━━━━━━━━━━━━━━' },
  violet: { name: 'Violet', emoji: '💜', top: '╭━━━〔', bottom: '╰━━━━━━━━━━━━━━━━━━━━╯', divider: '━━━━━━━━━━━━━━━━━━━━' },
  crimson: { name: 'Crimson', emoji: '❤️', top: '╭━━━〔', bottom: '╰━━━━━━━━━━━━━━━━━━━━╯', divider: '━━━━━━━━━━━━━━━━━━━━' },
  amber: { name: 'Amber', emoji: '🧡', top: '╭━━━〔', bottom: '╰━━━━━━━━━━━━━━━━━━━━╯', divider: '━━━━━━━━━━━━━━━━━━━━' }
};

export async function getMenuTheme() {
  const settings = await getSettings();
  const key = String(settings.menuTheme || 'emerald').toLowerCase();
  return { key: MENU_THEMES[key] ? key : 'emerald', ...MENU_THEMES[MENU_THEMES[key] ? key : 'emerald'] };
}

export async function getCommandCategories() {
  await commandsReady;
  const categories = MENU_CATEGORY_ORDER
    .map(key => ({
      key,
      name: MENU_CATEGORY_DETAILS[key].label,
      emoji: MENU_CATEGORY_DETAILS[key].emoji,
      menuCommand: MENU_CATEGORY_DETAILS[key].command,
      commands: [...new Set(commandCategories[key] || [])].sort((a, b) => a.localeCompare(b))
    }))
    .filter(category => category.commands.length);

  // Keep the original category keys available to existing category-menu plugins.
  const legacyKeys = Object.keys(commandCategories).filter(key => !MENU_CATEGORY_ORDER.includes(key));
  for (const key of legacyKeys) {
    categories.push({
      key,
      name: key.replace(/\s+Menu$/i, '').toUpperCase(),
      emoji: '•',
      menuCommand: '',
      commands: [...new Set(commandCategories[key] || [])].sort((a, b) => a.localeCompare(b))
    });
  }
  return { categories, total: MENU_CATEGORY_ORDER.reduce((sum, key) => sum + (commandCategories[key]?.length || 0), 0) };
}

export const MENU_STYLES = [
  { id: 1, name: 'Ultra Clean', bullet: '◆', header: '┌─「', footer: '└────────────' },
  { id: 2, name: 'Minimal', bullet: '›', header: '╭─', footer: '╰────────────' },
  { id: 3, name: 'Classic', bullet: '•', header: '╭─「', footer: '╰────────────' },
  { id: 4, name: 'Diamond', bullet: '◇', header: '┏━「', footer: '┗━━━━━━━━━━' },
  { id: 5, name: 'Neon', bullet: '✦', header: '『', footer: '』' },
  { id: 6, name: 'Arrow', bullet: '➤', header: '╭──', footer: '╰──────────' },
  { id: 7, name: 'Square', bullet: '▪', header: '┌──', footer: '└──────────' },
  { id: 8, name: 'Circle', bullet: '●', header: '╭──', footer: '╰──────────' },
  { id: 9, name: 'Star', bullet: '★', header: '✧「', footer: '✧────────' },
  { id: 10, name: 'Wave', bullet: '»', header: '〜「', footer: '〜────────' },
  { id: 11, name: 'Chain', bullet: '⛓ ▣', header: '╭•─⛓', footer: '╰•─⛓━━━━━━━━━━⛓─•╯' },
  { id: 12, name: 'Emerald Frame', bullet: '◆', header: '╭━━━〔', footer: '╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯' }
];

export async function getMenuStyle() {
  const settings = await getSettings();
  const id = Number(settings.menuStyle || 12);
  return MENU_STYLES.find(style => style.id === id) || MENU_STYLES[0];
}

export async function formatCommandList(commands, options = {}) {
  const style = await getMenuStyle();
  const theme = await getMenuTheme();
  const { prefix = '', fancy = false } = options;
  const lines = (commands || []).map(command => {
    const name = fancy ? command : command;
    return style.id === 11 ? `${theme.emoji} ⛓ ▣ ${prefix}${name}` : `│ ${theme.emoji} ${style.bullet} ${prefix}${name}`;
  });
  return lines.join('\n');
}
