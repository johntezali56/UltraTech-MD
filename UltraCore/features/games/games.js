export default {
  name: 'games',
  aliases: ['gameslist', 'arcade'],
  description: 'List available live mini-app games',
  run: async (context) => {
    const { client, m, prefix } = context;
    const text = `╭─❏ 「 ARCADE 」\n│ ❌⭕ ${prefix}ttt — Tic Tac Toe vs an unbeatable bot\n│ 🏃 ${prefix}runner — Endless runner, tap to jump\n│ ♟️ ${prefix}chess — Easy, normal, hard or 2 players\n│ 🐍 ${prefix}snake — Eat and grow\n│ 🧠 ${prefix}pairs — Match the pairs\n│ 🔢 ${prefix}2048 — Merge the tiles\n│ 🟡 ${prefix}connect4 — Vs bot or 2 players\n╰───────────────`;
    await client.sendMessage(m.chat, { text });
  }
};
