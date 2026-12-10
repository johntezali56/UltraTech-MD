import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import { botname, config } from '../../configuration/settings.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { sendHtmlView } from '../../libraries/WABuilder.js';
import { getGreeting, getInspirationalMessage, translateOutgoingContent } from '../../libraries/language.js';

const getTimeGreeting = () => {
  try { return getGreeting(); } catch {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Good night';
  }
};

const escapeForScript = (value) => JSON.stringify(String(value ?? '')).replace(/</g, '\\u003c');
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

function createAliveApp({ bot, caption, uptimeSeconds }) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;min-height:100%;background:transparent;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#eef7ff}
body{padding:12px}.card{max-width:360px;margin:auto;padding:16px;border-radius:20px;background:linear-gradient(145deg,#101b31,#172d45 55%,#17475a);box-shadow:0 8px 24px #0005;overflow:hidden}
.head{display:flex;align-items:center;justify-content:space-between;gap:8px}.brand{font-weight:800;letter-spacing:1px;font-size:14px}.live{font-size:11px;color:#a8f5cf;background:#164b43;padding:5px 9px;border-radius:20px}
h1{font-size:21px;margin:12px 0 2px;text-align:center}.sub{font-size:12px;color:#b8cce0;text-align:center;margin:0 0 10px}
#scene{display:block;width:100%;height:auto;border-radius:14px;background:linear-gradient(#102b43,#0b1a2b);touch-action:manipulation}
.stats{display:flex;justify-content:space-between;gap:8px;margin:12px 0}.stat{flex:1;background:#ffffff10;padding:9px;border-radius:11px;text-align:center}.label{font-size:10px;color:#9eb5c9;letter-spacing:1px}.value{font-size:15px;font-weight:700;margin-top:3px}
.actions{display:flex;gap:8px}.actions button{flex:1;border:1px solid #ffffff20;border-radius:12px;padding:10px 6px;background:#ffffff12;color:#fff;font-weight:700;font-size:12px}.actions button:active{transform:scale(.96);background:#2e7890}
.note{font-size:11px;text-align:center;color:#a9bfd0;margin:10px 0 0}.message{white-space:pre-wrap;font-size:12px;line-height:1.55;color:#d6e7f5;border-top:1px solid #ffffff20;margin-top:12px;padding-top:11px}
</style></head><body><main class="card">
<div class="head"><div class="brand">__BOT_PLACEHOLDER__</div><div class="live">● ONLINE</div></div>
<h1>🤖 I'M ALIVE</h1><p class="sub">Your bot is up and running</p>
<canvas id="scene" width="328" height="164" aria-label="Interactive animated robot"></canvas>
<div class="stats"><div class="stat"><div class="label">STATUS</div><div class="value" id="state">ACTIVE</div></div><div class="stat"><div class="label">UPTIME</div><div class="value" id="uptime">0d 0h 0m 0s</div></div></div>
<div class="actions"><button id="wave">👋 WAVE</button><button id="boost">⚡ BOOST</button><button id="reset">↻ RESET</button></div>
<p class="note" id="hint">Tap the robot or use the controls to interact.</p>
<div class="message" id="caption"></div>
</main><script>
(function(){
const c=document.getElementById('scene'),ctx=c.getContext('2d'),state=document.getElementById('state');
const caption=__CAPTION_PLACEHOLDER__,startUptime=__UPTIME_PLACEHOLDER__;
document.getElementById('caption').textContent=caption;
let t=0,boost=0,waveUntil=0,jump=0,last=performance.now();
const stars=Array.from({length:32},(_,i)=>({x:(i*47+13)%328,y:(i*29+9)%100,r:(i%3)+.6}));
function format(sec){sec=Math.floor(sec);return Math.floor(sec/86400)+'d '+Math.floor(sec%86400/3600)+'h '+Math.floor(sec%3600/60)+'m '+sec%60+'s'}
function wave(){waveUntil=performance.now()+1100;state.textContent='WAVING';document.getElementById('hint').textContent='Hello there! 👋'}
function draw(now){
const dt=Math.min((now-last)/16.67,2);last=now;t+=dt;
ctx.clearRect(0,0,328,164);
const bg=ctx.createLinearGradient(0,0,0,164);bg.addColorStop(0,'#153b58');bg.addColorStop(1,'#091827');ctx.fillStyle=bg;ctx.fillRect(0,0,328,164);
stars.forEach((s,i)=>{ctx.globalAlpha=.35+.4*Math.sin(t*.04+i);ctx.fillStyle='#c8efff';ctx.beginPath();ctx.arc((s.x-t*(.25+i%3)*.12+328)%328,s.y,s.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;
ctx.fillStyle='#28485b';ctx.fillRect(0,137,328,27);
ctx.strokeStyle='#47738a';ctx.beginPath();ctx.moveTo(0,137);ctx.lineTo(328,137);ctx.stroke();
const x=164+Math.sin(t*.025)*67,y=101-Math.abs(Math.sin(t*.11))*5-jump;
jump*=.88;
ctx.save();ctx.translate(x,y);
ctx.shadowColor='#56d9ff';ctx.shadowBlur=boost>0?25:12;
ctx.fillStyle='#43bfe5';ctx.fillRect(-18,-32,36,37);
ctx.shadowBlur=0;ctx.fillStyle='#102d43';ctx.fillRect(-11,-23,7,7);ctx.fillRect(4,-23,7,7);
ctx.fillStyle='#e7fbff';ctx.fillRect(-8,-7,16,3);
ctx.fillStyle='#238bb4';ctx.fillRect(-13,7,26,19);
ctx.fillStyle='#7be4ff';ctx.fillRect(-20,12,7,19);ctx.fillRect(13,12,7,19);
ctx.fillStyle='#9beaff';ctx.fillRect(-12,26,8,10);ctx.fillRect(4,26,8,10);
ctx.strokeStyle='#7be4ff';ctx.lineWidth=5;ctx.lineCap='round';
ctx.beginPath();ctx.moveTo(-17,11);ctx.lineTo(-25,20);ctx.stroke();
ctx.beginPath();ctx.moveTo(17,11);ctx.lineTo(25,now<waveUntil?3:20);ctx.stroke();
if(now<waveUntil){ctx.beginPath();ctx.moveTo(25,3);ctx.lineTo(29,-5+Math.sin(t*.3)*4);ctx.stroke()}
ctx.restore();
if(boost>0){boost--;ctx.fillStyle='#ffe28a';ctx.font='bold 12px system-ui';ctx.fillText('BOOST!',12,22)}
document.getElementById('uptime').textContent=format(startUptime+(Date.now()-window.__startedAt)/1000);
if(now>=waveUntil&&state.textContent==='WAVING')state.textContent='ACTIVE';
requestAnimationFrame(draw)
}
window.__startedAt=Date.now();
c.addEventListener('pointerdown',()=>{jump=25;wave()});
document.getElementById('wave').onclick=wave;
document.getElementById('boost').onclick=()=>{boost=45;state.textContent='BOOSTED';document.getElementById('hint').textContent='Turbo mode activated!';setTimeout(()=>{if(state.textContent==='BOOSTED')state.textContent='ACTIVE'},900)};
document.getElementById('reset').onclick=()=>{t=0;jump=0;boost=0;state.textContent='ACTIVE';document.getElementById('hint').textContent='Animation reset. Tap the robot to interact.'};
requestAnimationFrame(draw);
})();
</script></body></html>`.replace('__BOT_PLACEHOLDER__', escapeHtml(bot)).replace('__CAPTION_PLACEHOLDER__', escapeForScript(caption)).replace('__UPTIME_PLACEHOLDER__', String(Math.max(0, Number(uptimeSeconds) || 0)));
}

export default {
  name: 'alive',
  aliases: ['bot', 'isalive', 'status'],
  description: 'Shows an interactive live bot status mini-app',
  run: async (context) => {
    const { client, m, prefix, pict } = context;
    client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    try {
      const uptimeSeconds = process.uptime();
      const days = Math.floor(uptimeSeconds / 86400);
      const hours = Math.floor((uptimeSeconds % 86400) / 3600);
      const mins = Math.floor((uptimeSeconds % 3600) / 60);
      const secs = Math.floor(uptimeSeconds % 60);
      const uptimeStr = `${days}d ${hours}h ${mins}m ${secs}s`;
      const name = m.pushName || m.name || 'there';
      const greeting = getTimeGreeting();
      const inspiration = getInspirationalMessage(config.timezone);
      const baseCaption = `╭─❏ 「 I'M ALIVE 」\n│ ${greeting}, ${name}!\n│ I'm up and running.\n│ ✨ ${inspiration}\n│ Been alive for ${uptimeStr}.\n│ Type *${prefix}menu* if you need help.\n╰───────────────`;
      const translated = await translateOutgoingContent({ text: baseCaption });
      const caption = translated?.text || baseCaption;

      // Preserve the optional image attachment, then open the interactive status app.
      if (pict && Buffer.isBuffer(pict)) {
        await client.sendMessage(m.chat, { image: pict, caption });
      }

      const html = createAliveApp({
        bot: botname || 'UltraTech-MD',
        caption,
        uptimeSeconds
      });
      const sock = client.sock || client;
      await sendHtmlView(sock, m.chat, html, { quoted: m });

      client.sendMessage(m.chat, { react: { text: '🤖', key: m.reactKey } }).catch(() => {});

      // Keep the existing optional voice greeting behavior.
      const possibleAudioPaths = [
        path.join(__dirname, '..', 'Ali', 'test.mp3'),
        path.join(process.cwd(), 'Ali', 'test.mp3'),
        path.join(__dirname, 'Ali', 'test.mp3'),
      ];
      for (const audioPath of possibleAudioPaths) {
        try {
          if (fs.existsSync(audioPath)) {
            await client.sendMessage(m.chat, {
              audio: { url: audioPath },
              ptt: true,
              mimetype: 'audio/mpeg',
              fileName: 'ultratech-alive.mp3'
            });
            break;
          }
        } catch {}
      }
    } catch (error) {
      console.error('[ALIVE] Interactive status failed:', error);
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      const fallback = `╭─❏ 「 I'M ALIVE 」\n│ ${botname || 'UltraTech-MD'} is up and running.\n│ Type *${prefix}menu* if you need help.\n╰───────────────`;
      await sendInteractive(client, m, fallback).catch(() => {});
    }
  }
};
