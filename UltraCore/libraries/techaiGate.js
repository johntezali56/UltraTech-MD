/**
 * Mirrors the TechAI enablement rules used by the main message router.
 * The legacy ultratechagent key is accepted only when techai is unset.
 */
export function isTechAIEnabled(settings) {
  if (!settings || typeof settings !== 'object') return false;
  if (settings.techai === true || settings.techai === 'true') return true;
  return settings.techai == null && (
    settings.ultratechagent === true || settings.ultratechagent === 'true'
  );
}
