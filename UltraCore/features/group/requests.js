import groupAdminGuard from '../../utilities/botUtil/groupAdminAccess.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
    await groupAdminGuard(context, async () => {
        const { client, m } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });


const response = await client.groupRequestParticipantsList(m.chat);

if (response.length === 0) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return m.reply(`╭─❏ 「 REQUESTS」\n│ There are no pending join requests.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
}

let jids = ''; 

response.forEach((participant, index) => {
    jids +='+' + participant.jid.split('@')[0];
    if (index < response.length - 1) {
        jids += '\n│ '; 
    }
});

 sendInteractive(client, m, `╭─❏ 「 PENDING REQUESTS」
│ ${jids}\n│ \n│ Use .approve-all or .reject-all\n│ for everyone, .approve <code>\n│ e.g. .approve 254 for one country,\n│ or .approverandom <amount>\n│ e.g. .approverandom 300 random ones.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`); 


})

}
