import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import { getSettings, getGroupSettings, updateGroupSetting } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import { getDeviceMode } from '../../libraries/deviceMode.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const jidAliases = (value) => {
  if (!value) return [];
  const raw = String(value).trim().toLowerCase();
  const aliases = new Set([raw]);
  const number = raw.split('@')[0].split(':')[0].replace(/\D/g, '');
  if (number) aliases.add(number);
  return [...aliases];
};

const isParticipantAdmin = (participant) =>
  participant?.admin === 'admin' || participant?.admin === 'superadmin' ||
  participant?.isAdmin === true || participant?.isSuperAdmin === true;

const botIsGroupAdmin = async (client, chat) => {
  const metadata = await client.groupMetadata(chat);
  const me = client.user || {};
  const ownIds = new Set([
    ...jidAliases(me.id),
    ...jidAliases(me.lid),
    ...jidAliases(client.decodeJid ? client.decodeJid(me.id || '') : '')
  ]);
  return (metadata?.participants || []).some((participant) => {
    if (!isParticipantAdmin(participant)) return false;
    const participantIds = [
      participant.id, participant.jid, participant.lid, participant.phoneNumber,
      participant.phone_number, participant.pn, participant.number
    ].flatMap(jidAliases);
    return participantIds.some((id) => ownIds.has(id));
  });
};

export default async (context) => {
  await ownerGuard(context, async () => {
    const { client, m, args, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    const value = args[0]?.toLowerCase();
    const jid = m.chat;

    const formatStylishReply = (title, message) => {
      return `╭─❏ 「 ${title}」
│ ${message}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
    };

    if (!jid.endsWith('@g.us')) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      return await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", "This command is for groups only.") });
    }

    try {
      const settings = await getSettings();
      if (!settings) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", "No settings found. Please try again.") });
      }

      let groupSettings = await getGroupSettings(jid);
      if (!groupSettings) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", "No group settings found. Database's acting up, try again.") });
      }

      let isEnabled = groupSettings?.antiforeign === true;

      // WhatsApp may identify the bot by PN or LID. Compare all known aliases,
      // and only count participants whose admin role is explicitly set.
      const isBotAdmin = await botIsGroupAdmin(client, m.chat);

      const _ON  = new Set(['on','enable','enabled','activate','activated','true','1','yes','start']);
          const _OFF = new Set(['off','disable','disabled','deactivate','deactivated','false','0','no','stop']);
        if (_ON.has(value) || _OFF.has(value)) {
        if (!isBotAdmin) {
          await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
          return await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", "Make me an admin first, you clown. Can't touch antiforeign without juice.") });
        }

        const action = _ON.has(value);

        if (isEnabled === action) {
          await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
          return await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", `Antiforeign is already ${value.toUpperCase()}.\n│ \n│ 📌 Usage: ${prefix}antiforeign on | ${prefix}antiforeign off`) });
        }

        await updateGroupSetting(jid, 'antiforeign', action);
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
        return await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", `Antiforeign's now ${value.toUpperCase()}. Foreigners better watch out or get yeeted!\n│ \n│ 📌 Usage: ${prefix}antiforeign on | ${prefix}antiforeign off`) });
      }

          await client.sendMessage(m.chat, { react: { text: '📋', key: m.reactKey } });
          await sendInteractive(client, m, `╭─❏ 「 ANTIFOREIGN」
│ Status: ${groupSettings.antiforeign ? 'ON ✅' : 'OFF ❌'}\n│ \n│ Options:\n│ ${prefix}antiforeign on\n│ ${prefix}antiforeign off\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);

    } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      console.error('[Antiforeign] Error in command:', error);
      await client.sendMessage(m.chat, { text: formatStylishReply("ANTIFOREIGN", "Shit broke, couldn't mess with antiforeign. Database or something's fucked. Try later.") });
    }
  });
};
