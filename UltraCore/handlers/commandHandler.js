import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { dirname } from 'path';
import { developerGuard } from '../libraries/developerAccess.js';
import { sendInteractive } from '../libraries/sendInteractive.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const EXTRA_ALIASES = {
  fbdl: ['fb', 'facebook', 'fbvideo', 'fbdownload', 'facedown'],
  igdl: ['ig', 'instagram', 'insta', 'igvideo', 'igdownload'],
  tomp3: ['vid2audio', 'audio', 'videotoaudio', '2audio', 'toaudio'],
  tikdl: ['tiktok', 'tik', 'tt', 'ttdl', 'tiktokvid'],
  tikaudio: ['tikmp3', 'tiktokmp3', 'tikmusic'],
  twtdl: ['twitter', 'tw', 'xdl', 'xvideo', 'tweet', 'twdl', 'x'],
  ytmp3: ['ytaudio', 'ytmusic', 'youtubemp3', 'ytm3', 'yta'],
  ytmp4: ['ytvideo', 'youtubevideo', 'ytv', 'ytmp4dl'],
  yt: ['youtube', 'ytdl', 'ytdown'],
  yts: ['ytsearch', 'ytsrch', 'yttitle', 'search', 'youtubesearch'],
  play: ['ply', 'playy', 'pl', 'music'],
  video: ['vid', 'videodl'],
  alldl: ['anylink', 'universaldl'],
  igstory: ['instastory'],
  spotify: ['spotifydl', 'spoti', 'spt', 'spotifysong'],
  soundcloud: ['scdl', 'sc', 'soundclouddl'],
  pinterest: ['pinterestimg', 'pindl', 'pint'],
  mediafire: ['mf', 'mfiredl', 'medfire'],
  gitclone: ['gclone', 'gitdown', 'clonegit'],
  capcut: ['cap', 'capcutdl'],
  threads: ['threadsdl', 'tdl'],
  bilibili: ['bili', 'bilibilitv', 'bvideo', 'bvdl'],
  snackvideo: ['snack', 'snackvid', 'sck'],
  apk: ['apkdown', 'apkdl', 'app'],
  shazam: ['identify', 'songid', 'detectsong', 'whatmusic', 'findmusic', 'fmusic', 'getmusic', 'gmusic'],
  blocklist: ['listblock', 'lb', 'blockedlist', 'myblocked'],
  sticker: ['s', 'stk', 'stkr', 'make', 'stik', 'stikpack'],
  toimg: ['toimage', 'stickertoimg', 'stkimg'],
  attp: ['textsticker'],
  promote: ['makeadmin', 'addadmin', 'promoteuser'],
  demote: ['unadmin', 'removeadmin', 'deadmin', 'demoteuser'],
  remove: ['kick', 'removemember', 'removefrom', 'yeet', 'boot', 'k'],
  add: ['addmember', 'adduser'],
  link: ['invitelink', 'grouplink', 'gclink', 'invite', 'linkgc', 'linkgroup'],
  revoke: ['resetlink', 'revokelink', 'newlink', 'reset'],
  tagall: ['all', 'everyone', 'mention', 'mentionall'],
  tagadmins: ['admins', 'calladmins', 'mentionadmins', 'tagadminto'],
  warn: ['warns', 'warnlist'],
  close: ['mute', 'mutegroup'],
  open: ['unmute', 'unmutegroup', 'opengroup'],
  fetch: ['get', 'web', 'curl', 'url', 'http', 'https'],
  ping: ['p', 'speed', 'latency', 'response', 'pong', 'px'],
  menu: ['commands', 'list', 'cmds', 'm'],
  start: ['guru'],
  help: ['h', 'info', 'usage'],
  eval: ['ev', 'evl'],
  shell: ['sh', 'bash', 'terminal', 'exec'],
  restart: ['reboot', 'rs', 'redeploy'],
  resetwarn: ['dwarn', 'dewarn', 'warnreset', 'removewarn', 'rw', 'clearwarn'],
  stickerwm: ['wm', 'watermark', 'stickermark', 'stickerpack', 'stickername', 'packname'],
  tr: ['translate', 'tl', 'trans', 'trt'],
  togif: ['giftomp4'],
  gpt: ['chatgpt', 'openai', 'ai'],
  gemini: ['google-ai'],
  groq: ['groqai'],
  image: ['img', 'pic', 'searchimage', 'imgsearch'],
  google: ['gsearch', 'googlesearch'],
  wiki: ['wikipedia', 'wikisearch', 'wp'],
  lyrics: ['lyric', 'songlyrics', 'lrc'],
  movie: ['film', 'imdb', 'movieinfo'],
  github: ['gh', 'git', 'gitinfo'],
  npm: ['nodepackage'],
  wallpaper: ['wallpaperimg', 'bgimage'],
  uptime: ['up', 'ut', 'servertime', 'runtime', 'botuptime', 'howlong'],
  profile: ['me', 'myprofile', 'getpp', 'whois'],
  settings: ['config', 'botconfig', 'botsettings', 'mysettings', 'setting', 'setup', 'bset'],
  ban: ['blacklist', 'banuser'],
  unban: ['whitelist', 'unbanuser'],
  broadcast: ['bc', 'announce'],
  block: ['blockuser', 'blk', 'die'],
  unblock: ['unblockuser', 'ublk'],
  joingc: ['join', 'joingroup'],
  leavegc: ['leave', 'leavegroup', 'left'],
  del: ['delete', 'd'],
  screenshot: ['ss', 'ssweb'],
  retrieve: ['vv', 'xd', 'rvo'],
  checkid: ['id', 'cekid', 'idch'],
  fullpp: ['pp', 'setpp', 'setprofile', 'fpp'],
  kill: ['kickall'],
  botgc: ['groups', 'listgroup', 'listgroups', 'totalgroup', 'tg', 'lg'],
  darkgpt: ['wormgpt', 'worm'],
  toghibli: ['ghibli'],
  clearchat: ['clear', 'wipe'],
  pin: ['pinmsg', 'unpin'],
  oadmin: ['admin'],
  prefix: ['setprefix'],
  getcmd: ['cmd'],
  telesticker: ['ts'],
  autoview: ['autoviewstatus', 'view', 'autostatus', 'statusview'],
  anticall: ['callpriv', 'nocall', 'callblock'],
  antidelete: ['antidel', 'nodel', 'savedel', 'recoverdelete'],
  antiedit: ['antied', 'noedit', 'trackedit', 'edittrack'],
  antiviewonce: ['viewonce', 'vo', 'antionce', 'avoice', 'viewonceprotect'],
  autoreact: ['ar'],
  autolike: ['autolik', 'statuslike', 'likeall'],
  autoread: ['autotick', 'automark', 'autoblue', 'readall'],
  autobio: ['bio', 'setbio', 'updatebio'],
  stealth: ['ghost', 'invisible', 'stealthmode', 'hideme'],
  multiprefix: ['multipfx', 'multipref', 'allprefix', 'anyprefix'],
  antitag: ['notag', 'tagprot', 'tagprotect', 'blocktag'],
  antiforeign: ['foreign', 'antifor', 'foreignblock', 'kickforeign'],
  gcpresence: ['gcpres', 'groupstatus', 'grouppresence', 'gcp'],
  chatbotpm: ['chatbot', 'aipm', 'pmbot', 'dmai'],
  autoai: ['aireply', 'smartai', 'aimode', 'airespond'],
  presence: ['setpres', 'onlinestatus', 'setstatus', 'setonline'],
  reaction: ['setemoji', 'likeemoji', 'statusemoji', 'reactemoji'],
  stats: ['stat', 'botstats', 'botstat', 'statistics', 'botinfo'],
  messageprivacy: ['msgprivacy'],
  addsudo: ['addowner'],
  delsudo: ['delowner'],
  promoteall: ['pall'],
  demoteall: ['dall'],
  xreact: ['rch'],
  listonline: ['whoonline', 'onlinemembers', 'activemembers'],
  listactive: ['activelist', 'aet', 'activeusers', 'topactive', 'active'],
  liststicker: ['sl', 'totalsticker', 'stickert', 'stickerlist', 'stickercount'],
  antilinkgc: ['antlinkgc', 'nolinkgc', 'blocklinkgc', 'antigclink'],
  approve: ['approveall'],
  warncount: ['wc'],
  setwarncount: ['swc', 'setwarn', 'warnlimit'],
  mode: ['botmode', 'setmode'],
  device: ['setdevice', 'devicemode', 'platform', 'deviceset', 'setplatform'],
  upx: ['ghupload', 'uploadmedia'],
  upload: ['tourl', 'mediaurl', 'geturl', 'fileurl'],
  remini: ['hd', 'tohd', 'aienhance', 'hdimage', 'enhance', 'upscale'],
  base64: ['tobase64', 'b64', 'encode64', 'unbase64', 'debase64', 'frombase64', 'decode64', 'b64decode'],
  ngc: ['newgc', 'groupcreate', 'creategc', 'newgroup', 'creategroup'],
  ginfo: ['groupinfo', 'gcinfo', 'groupmeta', 'gmetadata', 'gcmeta'],
  wabot: ['addaibot', 'addwabot', 'gcaibot', 'addwhatsappbot'],
  disappearing: ['disappear', 'disap', 'dsp', 'gvanish', 'timer', 'ephemeral', 'vanish', 'gcvanish'],
  setwelcome: ['welcomemsg', 'customwelcome', 'setwelcomemsg'],
  setgoodbye: ['goodbyemsg', 'customgoodbye', 'setgoodbyemsg'],
  blockgc: ['bangc', 'silencegc', 'mutegc'],
  unblockgc: ['ungc', 'unbangc', 'unsilencegc'],
  blockedgcs: ['listblockedgc', 'bannedgcs', 'blockedgroups'],
  trustlink: ['addtrustedlink', 'allowlink', 'whitelistlink'],
  untrustlink: ['removetrustedlink', 'disallowlink', 'unwhitelistlink'],
  trustlist: ['listtrusted', 'trustedlinks', 'allowedlinks'],
  crm: ['compile', 'tojs', 'getjson'],
  run: ['resend', 'rerun', 'insp', 'inspect'],
  vupdate: ['update', 'vup', 'selfupdate', 'gitupdate'],
  cloneweb: ['clone', 'webclone', 'getsource'],
  'crm-snip': ['crmsnip', 'snip', 'csnip'],
  'crm-cmd': ['crmcmd', 'tocmd', 'ccmd'],
  addcmd: ['newcmd', 'savecmd', 'createcmd'],
  delcmd: ['delcommand', 'rmcmd', 'removecmd'],
  setmention: ['sm', 'setm'],
  gpp: ['setgpp', 'setgrouppp', 'setgcprofile', 'gcprofile', 'changegpp', 'grouppp', 'gcpp', 'groupphoto', 'setgroupphoto', 'gcpic', 'setgcpic', 'grouppic', 'setgrouppic'],
  xreport: ['xrp', 'reportspam', 'interopspam'],
  updatebails: ['ub', 'updatebaileys', 'reinstall', 'npmi'],
  gcname: ['changename', 'changegcname', 'groupname', 'editgcname', 'renamegc', 'setgcname', 'gcnm', 'renamegroup', 'gname']
};
export const COMMAND_RENAMES = Object.freeze({
  // Category menus: short, discoverable words that describe what users open.
  fullmenu: 'commandlist',
  groupmenu: 'groups',
  ownermenu: 'owner',
  settingsmenu: 'configuration',
  aimenu: 'intelligence',
  downloadmenu: 'downloads',
  generalmenu: 'general',
  utilsmenu: 'utilities',
  privacymenu: 'privacycommands',
  devmenu: 'developer',
  animemenu: 'anime',
  gamesmenu: 'playgames',
  editingmenu: 'editor',
  sportsmenu: 'sports',
  reactionsmenu: 'reactions',
  nsfwmenu: 'adult',
  logomenu: 'logos',
  effectsmenu: 'effects',
  herokumenu: 'hosting',
  // Common actions: use words people naturally type for the task.
  yt: 'youtube',
  yts: 'youtubesearch',
  ytmp3: 'youtubeaudio',
  ytmp4: 'youtubevideo',
  tikdl: 'tiktok',
  igdl: 'instagram',
  fbdl: 'facebook',
  twtdl: 'xdownload',
  google: 'websearch',
  wiki: 'wikipedia',
  movie: 'movieinfo',
  gpt: 'askai',
  image: 'imagesearch',
  npm: 'packageinfo',
  settings: 'botsettings',
  remove: 'kick',
  link: 'grouplink',
  tomp3: 'audio'
});

const LEGACY_ALIASES = Object.freeze({
  youtube: ['yt', 'ytdl', 'ytdown'],
  youtubesearch: ['yts', 'ytsearch', 'ytsrch', 'yttitle', 'search'],
  youtubeaudio: ['ytmp3', 'ytaudio', 'ytmusic', 'youtubemp3', 'ytm3', 'yta'],
  youtubevideo: ['ytmp4', 'ytvideo', 'youtubevideo', 'ytv', 'ytmp4dl'],
  tiktok: ['tikdl', 'tik', 'tt', 'ttdl', 'tiktokvid'],
  instagram: ['igdl', 'ig', 'insta', 'igvideo', 'igdownload'],
  facebook: ['fbdl', 'fb', 'fbvideo', 'fbdownload', 'facedown'],
  xdownload: ['twtdl', 'twitter', 'tw', 'xdl', 'xvideo', 'tweet', 'twdl', 'x'],
  websearch: ['google', 'gsearch', 'googlesearch'],
  wikipedia: ['wiki', 'wikisearch', 'wp'],
  movieinfo: ['movie', 'film', 'imdb'],
  imagesearch: ['image', 'img', 'pic', 'searchimage', 'imgsearch'],
  packageinfo: ['npm', 'nodepackage'],
  grouplink: ['link', 'invitelink', 'gclink', 'invite', 'linkgc', 'linkgroup'],
  telegramsticker: ['telesticker', 'ts']
});

const CATEGORY_DIRECTORY_KEYS = Object.freeze({
  Community: 'Community', Admin: 'Admin', Settings: 'Settings', Cognitive: 'Cognitive',
  Internet: 'Internet', System: 'System', Toolkit: 'Toolkit', Vault: 'Vault',
  Developer: 'Developer', Media: 'Media', Games: 'Games', Sports: 'Sports', Automation: 'Automation', Adult: 'Adult'
});


export const commands = {};
export const aliases = {};
export const commandCategories = {};
export const commandDescriptions = {};
export let totalCommands = 0;

function registerCommand(sourceName, run, metadata = {}, category = 'Other') {
  if (!sourceName || typeof run !== 'function') return;
  const name = COMMAND_RENAMES[sourceName] || sourceName;
  const isAdultCommand = String(category).toLowerCase() === 'adult' ||
    String(metadata.__legacyCategory || '').trim().toLowerCase() === 'adult menu';
  // Keep the first implementation if two plugin files export the same command,
  // but still expose it in the Adult category when an adult plugin declares it.
  if (commands[name]) {
    // Fallback feature modules may provide a newer category wrapper for an
    // already-registered command. Keep the original handler/count, but include
    // the command in that category's menu as well.
    if (isAdultCommand || metadata.__addCategoryOnDuplicate === true) {
      const targetCategory = isAdultCommand ? 'Adult' : category;
      const bucket = commandCategories[targetCategory] || (commandCategories[targetCategory] = []);
      if (!bucket.includes(name)) bucket.push(name);
      if (isAdultCommand) {
        const legacyBucket = commandCategories['Adult Menu'] || (commandCategories['Adult Menu'] = []);
        if (!legacyBucket.includes(name)) legacyBucket.push(name);
      }
    }
    return;
  }
  // Only explicitly selected UltraTech-MD developer commands are restricted.
  // The wrapper sits at registration level, so aliases receive the same protection.
  const DEVELOPER_ONLY_COMMANDS = new Set([
    'dev', 'devmenu', 'developer', 'devpanel',
    'shell', 'eval', 'getcmd', 'getfunc', 'encrypt',
    'runjs', 'run-js', 'run-py', 'run-c', 'run-c++',
    'carbon', 'cw', 'cloneweb'
  ]);
  const isDeveloperOnly = DEVELOPER_ONLY_COMMANDS.has(String(name).toLowerCase()) ||
    DEVELOPER_ONLY_COMMANDS.has(String(sourceName).toLowerCase());
  const protectedRun = async (context) => {
    if (isDeveloperOnly) {
      return developerGuard(context, () => run(context));
    }
    if (isAdultCommand) {
      const { client, m } = context || {};
      if (client && m) {
        await sendInteractive(client, m,
          '╭─❏ 「 18+ CONTENT WARNING 」\\n' +
          '│ This command may return adult or sexually\\n' +
          '│ explicit material. Adults only (18+).\\n' +
          '│ Do not use if you are under 18.\\n' +
          '╰───────────────\\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'
        );
      }
    }
    return run(context);
  };
  commands[name] = protectedRun;
  totalCommands++;

  const bucket = commandCategories[category] || (commandCategories[category] = []);
  bucket.push(name);
  const legacyCategory = String(metadata.__legacyCategory || '').trim();
  if (legacyCategory && legacyCategory !== category) {
    const legacyBucket = commandCategories[legacyCategory] || (commandCategories[legacyCategory] = []);
    legacyBucket.push(name);
  }
  commandDescriptions[name] = String(metadata.description || '').trim();

  const candidates = [
    ...(name !== sourceName ? [sourceName] : []),
    ...(metadata.aliases || []),
    ...(metadata.alias || []),
    ...(EXTRA_ALIASES[sourceName] || []),
    ...(EXTRA_ALIASES[name] || []),
    ...(LEGACY_ALIASES[name] || [])
  ];
  for (const candidate of candidates) {
    const alias = String(candidate || '').trim().toLowerCase();
    if (!alias || alias === name || commands[alias] || aliases[alias]) continue;
    aliases[alias] = name;
  }
}

export const commandsReady = (async () => {
  const possiblePaths = [
    path.join(__dirname, '..', 'commands'),
    path.join(__dirname, '..', 'features'),
    path.join(__dirname, '..', 'plugins'),
    path.join(__dirname, '..', 'modules', 'plugins')
  ];
  const targetPath = possiblePaths.find(p => fs.existsSync(p));

  if (!targetPath) {
    console.log('Plugins folder not found');
    return;
  }

  const orderedFiles = [];
  function collectFiles(directory) {
    const entries = fs.readdirSync(directory).sort((a, b) => a.localeCompare(b));
    for (const entry of entries) {
      const target = path.join(directory, entry);
      const stat = fs.statSync(target);
      if (stat.isDirectory()) collectFiles(target);
      else if (entry.endsWith('.js')) orderedFiles.push(target);
    }
  }
  collectFiles(targetPath);

  const orderPath = path.join(__dirname, '..', 'commands-order.json');
  let orderMap = new Map();
  try {
    const order = JSON.parse(fs.readFileSync(orderPath, 'utf8'));
    orderMap = new Map(order.map((relativePath, index) => [relativePath, index]));
  } catch {}
  orderedFiles.sort((a, b) => {
    const ar = path.relative(targetPath, a).split(path.sep).join('/');
    const br = path.relative(targetPath, b).split(path.sep).join('/');
    const ai = orderMap.has(ar) ? orderMap.get(ar) : Number.MAX_SAFE_INTEGER;
    const bi = orderMap.has(br) ? orderMap.get(br) : Number.MAX_SAFE_INTEGER;
    return ai - bi || ar.localeCompare(br);
  });

  for (const target of orderedFiles) {
    const entry = path.basename(target);
    try {
      const result = await import(pathToFileURL(target).href);
      const exported = result.default || result;
      const relativeDirectory = path.relative(targetPath, path.dirname(target)).split(path.sep).filter(Boolean);
      const rawDirectoryName = relativeDirectory[0] || 'System';
      const directoryName = Object.keys(CATEGORY_DIRECTORY_KEYS).find(key => key.toLowerCase() === rawDirectoryName.toLowerCase()) || rawDirectoryName;
      const nestedName = relativeDirectory[1] || '';
      const category = directoryName === 'Admin'
        ? (nestedName === 'dev' ? 'Developer' : 'Admin')
        : (CATEGORY_DIRECTORY_KEYS[directoryName] || directoryName);
      if (Array.isArray(exported)) {
        for (const item of exported) {
          if (item?.name && typeof item.run === 'function') registerCommand(item.name, item.run, item, category);
        }
      } else if (typeof exported === 'function') {
        registerCommand(path.basename(entry, '.js'), exported, {}, category);
      } else if (exported?.name && typeof exported.run === 'function') {
        registerCommand(exported.name, exported.run, exported, category);
      }
    } catch (error) {
      console.log(`Failed to load plugin ${entry}:`, error.message);
    }
  }

  // Older deployments may have a partially populated commands/ tree while the
  // newer adult plugins are already present under features/adult. Load only
  // missing adult commands from that directory so the +18 menu and handlers
  // stay in sync without changing the normal command precedence.
  const fallbackAdultPath = path.join(__dirname, '..', 'features', 'adult');
  if (targetPath !== path.join(__dirname, '..', 'features') && fs.existsSync(fallbackAdultPath)) {
    const entries = fs.readdirSync(fallbackAdultPath)
      .filter(entry => entry.endsWith('.js'))
      .sort((a, b) => a.localeCompare(b));
    for (const entry of entries) {
      const target = path.join(fallbackAdultPath, entry);
      try {
        const result = await import(pathToFileURL(target).href);
        const exported = result.default || result;
        if (Array.isArray(exported)) {
          for (const item of exported) {
            if (item?.name && typeof item.run === 'function') registerCommand(item.name, item.run, item, 'Adult');
          }
        } else if (typeof exported === 'function') {
          registerCommand(path.basename(entry, '.js'), exported, {}, 'Adult');
        } else if (exported?.name && typeof exported.run === 'function') {
          registerCommand(exported.name, exported.run, exported, 'Adult');
        }
      } catch (error) {
        console.log(`Failed to load fallback adult plugin ${entry}:`, error.message);
      }
    }
  }

  // Newer game and sports modules may exist under features/ while an
  // older commands/ tree is still the primary loader source. Load those
  // modules additively: existing handlers keep precedence, while genuinely
  // new commands increase the unique command total and category menus update.
  if (targetPath !== path.join(__dirname, '..', 'features')) {
    for (const [directory, category] of [['games', 'Games'], ['sports', 'Sports']]) {
      const fallbackPath = path.join(__dirname, '..', 'features', directory);
      if (!fs.existsSync(fallbackPath)) continue;
      const entries = fs.readdirSync(fallbackPath)
        .filter(entry => entry.endsWith('.js'))
        .sort((a, b) => a.localeCompare(b));
      for (const entry of entries) {
        const target = path.join(fallbackPath, entry);
        try {
          const result = await import(pathToFileURL(target).href);
          const exported = result.default || result;
          const registerFallback = item => {
            if (item?.name && typeof item.run === 'function') {
              registerCommand(item.name, item.run, { ...item, __addCategoryOnDuplicate: true }, category);
            }
          };
          if (Array.isArray(exported)) exported.forEach(registerFallback);
          else if (typeof exported === 'function') {
            registerCommand(path.basename(entry, '.js'), exported, { __addCategoryOnDuplicate: true }, category);
          } else registerFallback(exported);
        } catch (error) {
          console.log(`Failed to load fallback ${category.toLowerCase()} plugin ${entry}:`, error.message);
        }
      }
    }
  }

  // A real command always wins over an alias with the same spelling.
  for (const name of Object.keys(commands)) delete aliases[name];
  for (const category of Object.values(commandCategories)) category.sort((a, b) => a.localeCompare(b));
})();
