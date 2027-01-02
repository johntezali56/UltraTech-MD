import { makePDF } from '../../libraries/ultratechApi.js';
    import { getSettings } from '../../database/config.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

  export default {
      name: 'pdf',
      aliases: ['topdf', 'createpdf', 'makepdf'],
      description: 'Create a PDF from text',
      category: 'General',
      run: async (context) => {
          const { client, m } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
          const settings = await getSettings();
          const prefix = settings.prefix || '.';

          const query = (m.text || '').replace(/^\S+\s*/, '').trim();

          if (!query) {
              return sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Give me some text to convert.\n│ Example: ${prefix}pdf Hello world this is my document\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
          }

          await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

          try {
              const pdfBuf = await makePDF(query);

              await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
              await client.sendMessage(m.chat, {
                  document: pdfBuf,
                  mimetype: 'application/pdf',
                  fileName: `document_${Date.now()}.pdf`,
                  caption: `╭─❏ 「 PDF Cʀᴇᴀᴛᴇᴅ」
│ Here's your document.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
              });
          } catch {
              await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
              await sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ PDF creation failed. Try again.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
          }
      }
  };
  