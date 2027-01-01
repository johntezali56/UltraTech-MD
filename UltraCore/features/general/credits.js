export default async ({ client, m }) => {
  const chat = m.chat;

  try {
    await client.sendMessage(chat, {
      react: { text: '⌛', key: m.reactKey }
    });

    const credits = [
      '╭─❏ 「 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃 」',
      '│ An independent WhatsApp bot project.',
      '│',
      '│ Developed and maintained by the',
      '│ UltraTech-MD project team.',
      '│',
      '│ Built with open-source libraries and',
      '│ upstream projects. Their original',
      '│ authors retain credit for their work.',
      '╰───────────────',
      '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
    ].join('\n');

    await client.sendMessage(chat, { text: credits });
  } catch (error) {
    await client.sendMessage(chat, {
      react: { text: '❌', key: m.reactKey }
    }).catch(() => {});
    console.error('Error in credits command:', error);
    await client.sendMessage(chat, {
      text: '╭─❏ 「 Error 」\n│ Could not display credits. Please try again later.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
    });
  }
};
