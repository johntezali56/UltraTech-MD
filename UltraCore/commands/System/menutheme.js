import * as sourceModule from "../../features/general/menutheme.js";
const sourcePlugin = sourceModule.default ?? sourceModule;
const wrappedPlugin = sourcePlugin && typeof sourcePlugin === 'object' && !Array.isArray(sourcePlugin)
  ? { ...sourcePlugin, __legacyCategory: 'General Menu' }
  : sourcePlugin;
export default wrappedPlugin;
