import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
export default async (context) => {

    await ownerGuard(context, async () => {

    const { client, m } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

const Myself = await client.decodeJid(client.user.id);
    
    const {
                readreceipts,
                profile,
                status,
                online,
                last,
                groupadd,
                calladd
        } = await client.fetchPrivacySettings(true);
        
        const fnn = `╭─❏ 「 PRIVACY SETTINGS」
│ Name: ${client.user.name}\n│ Online: ${online}\n│ Profile Picture: ${profile}\n│ Last Seen: ${last}\n│ Read Receipt: ${readreceipts}\n│ Group Add: ${groupadd}\n│ Status: ${status}\n│ Call Add: ${calladd}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;


const avatar = await client.profilePictureUrl(Myself, 'image').catch(_ => 'https://telegra.ph/file/b34645ca1e3a34f1b3978.jpg');

await client.sendMessage(m.chat, { image: { url: avatar}, caption: fnn}) 


})

}
        
