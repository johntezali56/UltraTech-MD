import * as sourceModule from "../../features/search/stickersearch.js";
const sourcePlugin = sourceModule.default ?? sourceModule;
const legacyCategory = "Search Menu";
const wrappedPlugin = Array.isArray(sourcePlugin)
  ? sourcePlugin.map(item => item && typeof item === 'object' ? { ...item, __legacyCategory: legacyCategory } : item)
  : sourcePlugin && typeof sourcePlugin === 'object'
    ? { ...sourcePlugin, __legacyCategory: legacyCategory }
    : sourcePlugin;
export default wrappedPlugin;
