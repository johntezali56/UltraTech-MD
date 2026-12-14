/**
 * Returns whether the developer has explicitly enabled the personal TechAI listener.
 * The listener remains separately restricted to the configured developer in private chat.
 */
export function isTechAIEnabled(settings) {
  return settings?.techai === true || settings?.techai === 'true';
}
