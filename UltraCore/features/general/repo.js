import fs from 'fs';
import path from 'path';

const PROFILE_URL = 'https://github.com/johntezali56';
const REPO_URL = 'https://github.com/johntezali56/UltraTech-MD';
const CLONE_URL = 'https://github.com/johntezali56/UltraTech-MD.git';

export default {
  name: 'repo',
  aliases: ['repository', 'source'],
  description: 'Shows the developer profile and official UltraTech-MD project links',
  run: async ({ client, m }) => {
    const imagePath = path.resolve(process.cwd(), 'UltraCore', 'ultramd.jpg');
    const caption = [
      '╭━━━〔 DEVELOPER PROFILE 〕━━━',
      '┃',
      '┃  ALI  |  ULTRATECH',
      '┃  Founder & Lead Developer',
      '┃  GitHub: @johntezali56',
      '┃  ' + PROFILE_URL,
      '┃',
      '╰━━━━━━━━━━━━━━━━━━━━━━',
      '',
      '╭━━━〔 ULTRATECH-MD 〕━━━',
      '┃  ADVANCED WHATSAPP AUTOMATION',
      '┃',
      '┃  More than just a WhatsApp bot.',
      '┃  A whole new level of automation,',
      '┃  packed with tools, smart features',
      '┃  and a few surprises waiting to be',
      '┃  discovered. You haven\'t seen it all yet.',
      '┃',
      '┣━━━〔 PROJECT LINKS 〕━━━',
      '┃  Repository: ' + REPO_URL,
      '┃  Star project: ' + REPO_URL + '/stargazers',
      '┃  Releases: ' + REPO_URL + '/releases',
      '┃  Clone: ' + CLONE_URL,
      '╰━━━━━━━━━━━━━━━━━━━━━━',
      '',
      'BUILT WITH PURPOSE. POWERED BY INNOVATION.',
      '> 𝐔𝐋𝐓𝐑𝐀𝐓𝐄𝐂𝐇-𝐌𝐃'
    ].join('\n');

    if (fs.existsSync(imagePath)) {
      return client.sendMessage(m.chat, { image: fs.readFileSync(imagePath), caption });
    }
    return client.sendMessage(m.chat, { text: caption });
  }
};
