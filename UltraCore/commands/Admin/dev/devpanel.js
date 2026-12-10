import * as sourceModule from "../../../features/developer/devpanel.js";
const sourcePlugin = sourceModule.default ?? sourceModule;
const legacyCategory = "Developer Menu";
const wrappedPlugin = Array.isArray(sourcePlugin)
  ? sourcePlugin.map(item => item && typeof item === 'object' ? { ...item, __legacyCategory: legacyCategory } : item)
  : sourcePlugin && typeof sourcePlugin === 'object'
    ? { ...sourcePlugin, __legacyCategory: legacyCategory }
    : sourcePlugin;
export default wrappedPlugin;
