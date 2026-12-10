import fs from 'fs';
import path from 'path';

const REPO_URL = 'https://github.com/johntezali56/UltraTech-MD';
const CLONE_URL = 'https://github.com/johntezali56/UltraTech-MD.git';

export default {
  name: 'repo',
  aliases: ['repository', 'source'],
  description: 'Shows the official UltraTech-MD GitHub repository',
  run: async ({ client, m }) => {
    const imagePath = path.resolve(process.cwd(), 'UltraCore', 'ultramd.jpg');
    const caption = [
      '╭─❏ 「 ULTRATECH-MD REPOSITORY 」',
      '│ Official source code and releases',
      '│',
      `│ View: ${REPO_URL}`,
      `│ Star: ${REPO_URL}/stargazers`,
      `│ Clone: ${CLONE_URL}`,
      '╰───────────────',
      '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
    ].join('\n');
    if (fs.existsSync(imagePath)) {
      return client.sendMessage(m.chat, { image: fs.readFileSync(imagePath), caption });
    }
    return client.sendMessage(m.chat, { text: caption });
  }
};
