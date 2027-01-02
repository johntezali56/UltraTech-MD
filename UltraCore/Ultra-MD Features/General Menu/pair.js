import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import { sendInteractive } from '../../libraries/sendInteractive.js';

function cleanNumber(input) {
    return String(input || '').replace(/\D/g, '').replace(/^00/, '');
}

function footer() {
    return '𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';
}

export default {
    name: 'pair',
    aliases: ['getcode', 'paircode', 'pairingcode', 'connect'],
    description: 'Generates a WhatsApp multi-device pairing code for the bot session',
    run: async (context) => {
        const { client, m, text, prefix } = context;
        const react = async (emoji) => client.sendMessage(m.chat, { react: { text: emoji, key: m.reactKey } }).catch(() => {});

        try {
            await react('⌛');
            if (!text?.trim()) {
                await sendInteractive(client, m, `╭─❏ 「 Pᴀɪʀɪɴɢ 」\n│ Enter the WhatsApp number\n│ with country code.\n│ Usage: *${prefix}pair 2547XXXXXXXX*\n╰───────────────\n> ${footer()}`);
                return;
            }

            const number = cleanNumber(text);
            if (number.length < 8 || number.length > 15) {
                await sendInteractive(client, m, `╭─❏ 「 Iɴᴠᴀʟɪᴅ Nᴜᴍʙᴇʀ 」\n│ Use 8–15 digits including\n│ the country calling code.\n╰───────────────\n> ${footer()}`);
                return;
            }

            const authState = global._ultratechPairingAuthState;
            if (!client?.ws || client.ws.isOpen !== true) {
                await sendInteractive(client, m, `╭─❏ 「 Pᴀɪʀɪɴɢ Nᴏᴛ Rᴇᴀᴅʏ 」\n│ WhatsApp is still connecting.\n│ Wait until the bot is ready,\n│ then request a new code.\n╰───────────────\n> ${footer()}`);
                return;
            }
            if (authState?.creds?.registered || client.user) {
                await sendInteractive(client, m, `╭─❏ 「 Aʟʀᴇᴀᴅʏ Lɪɴᴋᴇᴅ 」\n│ This bot session is already\n│ linked to a WhatsApp account.\n│ Unlink/reset the session safely\n│ before pairing another account.\n╰───────────────\n> ${footer()}`);
                return;
            }
            if (global._ultratechPairingInProgress) {
                await sendInteractive(client, m, `╭─❏ 「 Pᴀɪʀɪɴɢ 」\n│ A pairing request is already\n│ running. Please wait.\n╰───────────────\n> ${footer()}`);
                return;
            }

            global._ultratechPairingInProgress = true;
            await sendInteractive(client, m, `╭─❏ 「 Pᴀɪʀɪɴɢ 」\n│ Requesting a code for ${number}\n│ from the active bot session...\n╰───────────────\n> ${footer()}`);

            let code;
            try {
                code = await client.requestPairingCode(number);
            } finally {
                global._ultratechPairingInProgress = false;
            }
            if (!code || typeof code !== 'string') throw new Error('WhatsApp did not return a pairing code.');

            const rawCode = code.replace(/\s/g, '').replace(/-/g, '');
            const displayCode = rawCode.match(/.{1,4}/g)?.join('-') || rawCode;
            try {
                const msg = generateWAMessageFromContent(m.chat, {
                    interactiveMessage: {
                        body: { text: `╭─❏ 「 Pᴀɪʀɪɴɢ Cᴏᴅᴇ 」\n│ Number: ${number}\n│ Code: *${displayCode}*\n│\n│ On the phone for this number:\n│ WhatsApp → Linked Devices\n│ → Link a Device → Link with\n│ phone number instead.\n│ Enter the code before it expires.\n╰───────────────\n> ${footer()}` },
                        footer: { text: footer() },
                        nativeFlowMessage: {
                            messageVersion: 1,
                            buttons: [{
                                name: 'cta_copy',
                                buttonParamsJson: JSON.stringify({ display_text: 'Copy pairing code', copy_code: rawCode })
                            }]
                        }
                    }
                }, { userJid: client.user?.id });
                await client.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
            } catch (buttonError) {
                console.error('[pair] interactive copy failed:', buttonError?.message || buttonError);
                await sendInteractive(client, m, `╭─❏ 「 Pᴀɪʀɪɴɢ Cᴏᴅᴇ 」\n│ Number: ${number}\n│ Code: *${displayCode}*\n│\n│ Enter this code in WhatsApp:\n│ Linked Devices → Link a Device\n│ → Link with phone number instead.\n╰───────────────\n> ${footer()}`);
            }
            await react('✅');
        } catch (error) {
            global._ultratechPairingInProgress = false;
            console.error('[pair] pairing request failed:', error?.message || error);
            await react('❌');
            await sendInteractive(client, m, `╭─❏ 「 Pᴀɪʀɪɴɢ Fᴀɪʟᴇᴅ 」\n│ ${error?.message || 'WhatsApp could not create a pairing code.'}\n│\n│ Confirm the number is active\n│ on WhatsApp and try again.\n╰───────────────\n> ${footer()}`);
        }
    }
};
