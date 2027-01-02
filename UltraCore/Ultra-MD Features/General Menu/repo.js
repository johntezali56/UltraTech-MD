import fs from 'fs';
import path from 'path';

const REPO_URL = 'https://github.com/johntezali56/UltraTech-MD';
const CLONE_URL = 'https://github.com/johntezali56/UltraTech-MD.git';

export default {
  name: 'repo',
  aliases: ['repository', 'source'],
  description: 'Shows the UltraTech-MD source repository and project links',
  run: async ({ client, m }) => {
    const imagePath = path.resolve(process.cwd(), 'UltraCore', 'ultramd.jpg');
    const caption = [
      '╭─❏ 「 ULTRATECH-MD REPOSITORY 」',
      '│ Official GitHub repository for UltraTech-MD.',
      '│ Explore the bot source code, command modules,',
      '│ project updates, and published releases.',
      '│',
      '│ SOURCE CODE',
      '│ ' + REPO_URL,
      '│',
      '│ RELEASES',
      '│ ' + REPO_URL + '/releases',
      '│',
      '│ STAR THE PROJECT',
      '│ ' + REPO_URL + '/stargazers',
      '│',
      '│ CLONE REPOSITORY',
      '│ ' + CLONE_URL,
      '╰────────────────────',
      '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
    ].join('\n');
    if (fs.existsSync(imagePath)) {
      return client.sendMessage(m.chat, { image: fs.readFileSync(imagePath), caption });
    }
    return client.sendMessage(m.chat, { text: caption });
  }
};
