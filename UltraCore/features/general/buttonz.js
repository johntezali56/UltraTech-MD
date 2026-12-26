import makeWASocket from '@whiskeysockets/baileys';

export default {
  name: 'buttonz',
  aliases: ['btn'],
  description: 'Displays a list selection menu',
  run: async (context) => {
    const { client, m } = context;

    try {
      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
      await client.sendMessage(m.chat, {
        text: `╭─❏ 「 Mᴇɴᴜ」
│ Choose an option from the list:\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`,
        footer: '𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃',
        sections: [
          {
            title: 'General Commands',
            rows: [
              { title: 'Help', rowId: '.help' },
              { title: 'Ping', rowId: '.ping' },
              { title: 'Info', rowId: '.info' }
            ]
          },
          {
            title: 'Fun Commands',
            rows: [
              { title: 'Random Fact', rowId: '.fact' },
              { title: 'Joke', rowId: '.joke' }
            ]
          }
        ],
        buttonText: 'Open Menu',
        headerType: 1,
        viewOnce: true
      });

    } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      console.error(`Menu command error: ${error.stack}`);
    }
  }
};
