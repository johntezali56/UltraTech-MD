import ownerGuard from '../../utilities/botUtil/ownerAccess.js'; 
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
    await ownerGuard(context, async () => {


        const { client, m, args, participants, text } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });


if (!m.isGroup) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, `╭─❏ 「 TAG 」
│ \n│ Command meant for groups.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
}



client.sendMessage(m.chat, { text : text ? text : 'Attention Here' , mentions: participants.map(a => a.id)});

});

}
