import plugins from '../../features/downloads/platformDownloads.js';

export default plugins.map(plugin => ({
  ...plugin,
  __legacyCategory: 'Download Menu'
}));
