/**
 * Mirrors the TechAI enablement rules used by the main message router.
 * Defaults to ON when unset so server reboots on ephemeral hosts (Render) do not turn Annie off.
 */
export function isTechAIEnabled(settings) {
  if (!settings || typeof settings !== 'object') return true;
  if (settings.techai === false || settings.techai === 'false') return false;
  if (settings.techai === true || settings.techai === 'true') return true;
  if (settings.ultratechagent === false || settings.ultratechagent === 'false') return false;
  return true;
}
