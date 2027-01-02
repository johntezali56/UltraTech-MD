import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { botname } from '../../configuration/settings.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { sendHtmlView } from '../../libraries/WABuilder.js';
import { getGreeting } from '../../libraries/language.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const getTimeGreeting = () => {
  try { return getGreeting(); } catch {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Good night';
  }
};

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

async function measureSocketPing(client) {
  const socket = client?.sock || client;
  const ws = socket?.ws || socket?.ev?.ws;
  if (!ws || typeof ws.ping !== 'function' || typeof ws.once !== 'function') return null;
  // ws uses readyState 1 for OPEN. Avoid sending control frames on a closed socket.
  if (typeof ws.readyState === 'number' && ws.readyState !== 1) return null;

  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ws.off?.('pong', onPong);
      resolve(value);
    };
    const onPong = () => finish(Math.max(0, Date.now() - started));
    const timer = setTimeout(() => finish(null), 2500);

    try {
      ws.once('pong', onPong);
      ws.ping();
    } catch {
      finish(null);
    }
  });
}

async function getRuntimeSnapshot(client) {
  const memory = process.memoryUsage();
  const uptime = Math.max(1, process.uptime());
  const cpu = process.cpuUsage();
  const cpuCount = Math.max(1, os.cpus().length);
  const cpuPercent = Math.min(100, ((cpu.user + cpu.system) / 1e6 / uptime / cpuCount) * 100);
  const ping = await measureSocketPing(client);

  let version = 'Unknown';
  const packageCandidates = [
    path.resolve(__dirname, '../../..', 'package.json'),
    path.resolve(process.cwd(), 'package.json')
  ];
  for (const packagePath of packageCandidates) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      if (packageJson.version) {
        version = packageJson.version;
        break;
      }
    } catch {}
  }

  return {
    rssMb: Math.round(memory.rss / 1024 / 1024),
    heapMb: Math.round(memory.heapUsed / 1024 / 1024),
    cpuPercent: Number(cpuPercent.toFixed(1)),
    pingMs: ping,
    version,
    cores: cpuCount,
    platform: os.platform()
  };
}

function createAliveApp({ bot, uptimeSeconds, greeting, snapshot }) {
  const data = JSON.stringify(snapshot).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="theme-color" content="#070b13"><style>
:root{color-scheme:dark;--cyan:#61e7ff;--blue:#398bff;--purple:#a77bff;--muted:#8292a8;--panel:#0c1320}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:transparent;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#edf6ff}
body{padding:10px}.card{max-width:370px;margin:auto;padding:15px;border:1px solid #26364c;border-radius:22px;background:radial-gradient(ellipse at 50% 24%,#14283b 0,#0a111d 48%,#070b13 100%);box-shadow:0 12px 35px #0009;overflow:hidden;position:relative}
.card:before{content:"";position:absolute;inset:7px;border:1px solid #8d70ff20;border-radius:16px;pointer-events:none}
.head{display:flex;align-items:center;justify-content:space-between;gap:8px;position:relative}.brand{font-weight:850;letter-spacing:1.1px;font-size:13px}.live{font-size:10px;color:#86f5c0;background:#10382e;border:1px solid #1b7155;padding:5px 9px;border-radius:20px;white-space:nowrap}.dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#43f0a0;margin-right:5px;box-shadow:0 0 9px #43f0a0}
h1{font-size:19px;letter-spacing:2px;margin:13px 0 2px;text-align:center}.sub{font-size:11px;color:#9eafc4;text-align:center;margin:0 0 8px}
#scene{display:block;width:100%;height:auto;border-radius:16px;background:linear-gradient(160deg,#0b1727,#080d17);touch-action:manipulation;border:1px solid #243b52}
.moods{display:flex;gap:6px;justify-content:center;margin:9px 0 2px}.moods button,.tools button{border:1px solid #2a3c53;border-radius:10px;padding:7px 9px;background:#0d1725;color:#c8d9ed;font-weight:700;font-size:10px}.moods button.active{border-color:#6b8dff;color:#fff;background:#18233c;box-shadow:0 0 12px #6b8dff25}
.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:10px 0}.stat{background:#0b1421;border:1px solid #1c2c40;padding:8px;border-radius:11px;text-align:center;min-width:0}.label{font-size:9px;color:#8298b2;letter-spacing:1px}.value{font-size:13px;font-weight:750;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.value.small{font-size:11px}
.actions{display:flex;gap:7px}.actions button{flex:1;border:1px solid #315d83;border-radius:12px;padding:10px 5px;background:linear-gradient(180deg,#142a40,#0c1a2a);color:#eafaff;font-weight:800;font-size:11px;box-shadow:inset 0 1px #ffffff12}.actions button:active,.tools button:active{transform:scale(.96)}
.actions button:nth-child(2){border-color:#6549a2;color:#d9c5ff}.actions button:nth-child(3){border-color:#713d55;color:#ffc5d4}
.tools{display:flex;gap:7px;margin-top:8px}.tools button{flex:1}
.note{font-size:11px;line-height:1.5;text-align:center;color:#a9bfd0;margin:10px 0 2px;min-height:17px}.foot{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #1c2b3e;margin-top:10px;padding-top:9px;color:#687e98;font-size:9px;letter-spacing:.7px}
.power-off #scene{filter:brightness(.25) saturate(.35)}.power-off .live{color:#ffb6c2;background:#351722;border-color:#6b2d40}.power-off .dot{background:#ff607b;box-shadow:0 0 8px #ff607b}
.tools{flex-wrap:wrap}.headbtns{display:flex;gap:6px;align-items:center}.mute{border:1px solid #2a3c53;border-radius:20px;padding:5px 8px;background:#0d1725;color:#c8d9ed;font-size:10px}
.bond{margin:9px 0 0}.bondtop{display:flex;justify-content:space-between;font-size:9px;color:#8298b2;letter-spacing:1px;margin-bottom:4px}.bondbar{height:7px;border-radius:5px;background:#101b2a;border:1px solid #223449;overflow:hidden}.bondfill{height:100%;width:0%;background:linear-gradient(90deg,#61e7ff,#a77bff);box-shadow:0 0 8px #6b8dff70;transition:width .35s ease}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style></head><body><main class="card" id="card">
<div class="head"><div class="brand">◈ __BOT__</div><div class="headbtns"><button class="mute" id="mute">🔊</button><button class="live" id="power"><span class="dot"></span><span id="onlineText">ONLINE</span></button></div></div>
<h1>I'M ALIVE</h1><p class="sub">__GREETING__ · your friendly bot companion</p>
<canvas id="scene" width="340" height="190" aria-label="Interactive animated UltraTech robot"></canvas>
<div class="moods" id="moods"><button class="active" data-mood="auto">✧ Auto</button><button data-mood="friendly">☺ Friendly</button><button data-mood="focused">◉ Focused</button><button data-mood="excited">✦ Excited</button><button data-mood="sleepy">☾ Sleepy</button></div>
<div class="stats">
<div class="stat"><div class="label">BOT STATUS</div><div class="value" id="state">READY</div></div>
<div class="stat"><div class="label">UPTIME</div><div class="value" id="uptime">0d 0h 0m 0s</div></div>
<div class="stat"><div class="label">CPU / PROCESS</div><div class="value" id="cpu">__CPU__%</div></div>
<div class="stat"><div class="label">RAM / PROCESS</div><div class="value" id="ram">__RAM__ MB</div></div>
<div class="stat"><div class="label">PING</div><div class="value" id="ping">__PING__</div></div>
<div class="stat"><div class="label">VERSION</div><div class="value" id="version">v__VERSION__</div></div>
</div>
<div class="bond"><div class="bondtop"><span id="bondlabel">BOND LEVEL 1</span><span id="bondxp">0/5</span></div><div class="bondbar"><div class="bondfill" id="bondfill"></div></div></div>
<div class="actions"><button id="wave">👋 WAVE</button><button id="boost">⚡ BOOST</button><button id="reset">↻ RESET</button></div>
<div class="tools"><button id="compliment">♡ COMPLIMENT</button><button id="joke">😂 JOKE</button><button id="refresh">⟳ REFRESH</button></div>
<p class="note" id="hint">Tap your robot friend. It might have a surprise for you.</p>
<div class="foot"><span>ULTRATECH-MD</span><span>BUILT WITH ♥ BY DRKNET</span></div>
</main><script>
(function(){
const c=document.getElementById('scene'),ctx=c.getContext('2d'),card=document.getElementById('card');
const state=document.getElementById('state'),hint=document.getElementById('hint');
const startUptime=__UPTIME__,snapshot=__SNAPSHOT__;
const compliments=['You make this chat a little brighter. ✨','Keep going. You are doing better than you think. 💙','A little progress is still progress.','You have excellent timing — I just woke up!','Stay curious. Stay awesome.'];
const jokes=['Why do programmers prefer dark mode? Because light attracts bugs. 🐛','I would tell you a UDP joke, but you might not get it.','There are 10 kinds of people: those who understand binary, and those who don\'t.','I am not lazy, I am just in energy-saving mode. 🔋','Why did the robot go on a diet? Too many bytes. 😄'];
let t=0,boost=0,jump=0,tilt=0,waveUntil=0,blink=0,blinkAt=90+Math.random()*100;
let mood='friendly',autoMood=true,autoMoodIndex=0,nextMoodAt=performance.now()+14000,powered=true,boot=0,easter=0,last=performance.now(),lastTap=0;
const stars=Array.from({length:42},(_,i)=>({x:(i*71+17)%340,y:(i*37+11)%190,r:.5+(i%3)*.45}));
let muted=false,audioCtx=null,particles=[],bondXp=0,bondLevel=1;
function beep(freq,dur,type){if(muted)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type||'sine';o.frequency.value=freq;g.gain.setValueAtTime(.05,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}catch(e){}}
function spawnSparkles(x,y,n,col){for(let i=0;i<(n||14);i++){const a=Math.random()*Math.PI*2,sp=1+Math.random()*2.6;particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1,life:1,col:col||(Math.random()>.5?'#8deaff':'#c7a7ff')})}}
function bondNeed(lvl){return 5+lvl*2}
function addBond(n){bondXp+=n;let need=bondNeed(bondLevel);while(bondXp>=need){bondXp-=need;bondLevel++;need=bondNeed(bondLevel);spawnSparkles(170,95,26,'#ffe08a');beep(880,.18,'triangle');setTimeout(()=>beep(1180,.2,'triangle'),120);hint.textContent='Bond level up! We are now level '+bondLevel+'. ✦'}
document.getElementById('bondlabel').textContent='BOND LEVEL '+bondLevel;document.getElementById('bondxp').textContent=bondXp+'/'+need;document.getElementById('bondfill').style.width=Math.min(100,Math.round(bondXp/need*100))+'%'}
function format(sec){sec=Math.floor(sec);return Math.floor(sec/86400)+'d '+Math.floor(sec%86400/3600)+'h '+Math.floor(sec%3600/60)+'m '+sec%60+'s'}
function setMood(next){if(next==='auto'){autoMood=true;autoMoodIndex=0;mood='friendly';nextMoodAt=performance.now()+14000;hint.textContent='Auto personality is on. I’ll change expressions from time to time.'}else{autoMood=false;mood=next;hint.textContent='Mood set to '+mood+'. Still here for you.'}document.querySelectorAll('[data-mood]').forEach(b=>b.classList.toggle('active',b.dataset.mood===(autoMood?'auto':mood)))}
function wave(){if(!powered)return;waveUntil=performance.now()+1200;tilt=-.18;state.textContent='WAVING';hint.textContent='Hey there! Good to see you. 👋';beep(660,.12,'sine');addBond(1)}
function compliment(){hint.textContent=compliments[Math.floor(Math.random()*compliments.length)];jump=8;spawnSparkles(170,95,10,'#ff9ec6');beep(520,.15,'sine');addBond(1)}
function tellJoke(){hint.textContent=jokes[Math.floor(Math.random()*jokes.length)];jump=6;beep(440,.12,'square');addBond(1)}
function powerToggle(){powered=!powered;card.classList.toggle('power-off',!powered);document.getElementById('onlineText').textContent=powered?'ONLINE':'BOT ONLINE · ROBOT OFF';state.textContent=powered?'READY':'DISPLAY OFF';hint.textContent=powered?'I’m back! Did you miss me?':'Robot display powered down. Your WhatsApp bot remains online.';if(powered)boot=1}
function draw(now){
const dt=Math.min((now-last)/16.67,2);last=now;t+=dt;
if(autoMood&&powered&&now>=nextMoodAt){const cycle=['friendly','focused','excited','sleepy'];autoMoodIndex=(autoMoodIndex+1)%cycle.length;mood=cycle[autoMoodIndex];nextMoodAt=now+14000;document.querySelectorAll('[data-mood]').forEach(b=>b.classList.toggle('active',b.dataset.mood==='auto'))}
ctx.clearRect(0,0,340,190);
const bg=ctx.createLinearGradient(0,0,0,190);bg.addColorStop(0,'#0d1a2a');bg.addColorStop(1,'#070d17');ctx.fillStyle=bg;ctx.fillRect(0,0,340,190);
stars.forEach((s,i)=>{ctx.globalAlpha=.18+.25*Math.sin(t*.025+i);ctx.fillStyle=i%4===0?'#b99aff':'#80eaff';ctx.beginPath();ctx.arc((s.x-t*(.12+i%3*.04)+340)%340,s.y,s.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;
ctx.strokeStyle='#26445b';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(170,158,78+Math.sin(t*.04)*2,10,0,0,Math.PI*2);ctx.stroke();
if(powered){
const bob=Math.sin(t*.055)*2.2,breath=Math.sin(t*.045)*1.5;
jump*=Math.pow(.86,dt);tilt*=Math.pow(.91,dt);
ctx.save();ctx.translate(170,112+bob-jump);ctx.rotate(tilt+Math.sin(t*.018)*.025);
const glow=ctx.createRadialGradient(0,-16,8,0,-16,76);glow.addColorStop(0,'#173c54aa');glow.addColorStop(1,'#0b142000');ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(0,-13,76,75,0,0,Math.PI*2);ctx.fill();
// legs and compact body
ctx.fillStyle='#18283a';ctx.strokeStyle='#63849e';ctx.lineWidth=2;roundRect(ctx,-29,31,19,22,7);roundRect(ctx,10,31,19,22,7);
ctx.fillStyle='#101c2b';roundRect(ctx,-31,-4,62,46+breath,15);ctx.strokeStyle='#506d87';ctx.stroke();
ctx.fillStyle='#67dfff';ctx.shadowColor='#4edfff';ctx.shadowBlur=boost>0?24:9;roundRect(ctx,-4,10,8,8,3);ctx.shadowBlur=0;
// arms
ctx.strokeStyle='#7794ac';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-28,5);ctx.lineTo(-42,18);ctx.stroke();ctx.beginPath();ctx.moveTo(28,5);ctx.lineTo(42,waveUntil>now? -1:18);ctx.stroke();
ctx.fillStyle='#1b2d41';ctx.strokeStyle='#7a9bb5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-44,20,7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(44,waveUntil>now?-4:20,7,0,Math.PI*2);ctx.fill();ctx.stroke();
// head shell
ctx.shadowColor='#56dfff';ctx.shadowBlur=powered?12:0;ctx.fillStyle='#182b40';ctx.strokeStyle='#83a6c2';ctx.lineWidth=2.5;roundRect(ctx,-43,-59,86,66,22);ctx.stroke();ctx.shadowBlur=0;
ctx.fillStyle='#070e19';roundRect(ctx,-35,-51,70,50,17);
// side ear pieces
ctx.fillStyle='#203b53';ctx.strokeStyle='#6ddfff';ctx.lineWidth=2;roundRect(ctx,-51,-39,10,25,5);ctx.stroke();roundRect(ctx,41,-39,10,25,5);ctx.stroke();
// eye glow and expressions
const eyeGlow=mood==='excited'?'#c18cff':'#62eaff';ctx.shadowColor=eyeGlow;ctx.shadowBlur=12+Math.sin(t*.08)*5;ctx.fillStyle=eyeGlow;
const closed=blink>0||mood==='sleepy'||!powered;
if(closed){ctx.fillRect(-22,-27,13,2);ctx.fillRect(9,-27,13,2)}
else if(mood==='focused'){roundRect(ctx,-22,-32,13,10,3);roundRect(ctx,9,-32,13,10,3)}
else if(mood==='excited'){ctx.beginPath();ctx.arc(-16,-27,7,0,Math.PI*2);ctx.arc(16,-27,7,0,Math.PI*2);ctx.fill()}
else{ctx.beginPath();ctx.arc(-16,-27,5.5,0,Math.PI*2);ctx.arc(16,-27,5.5,0,Math.PI*2);ctx.fill()}
ctx.shadowBlur=0;
ctx.strokeStyle='#8deaff';ctx.lineWidth=2;ctx.beginPath();if(mood==='sleepy'||closed){ctx.moveTo(-7,-12);ctx.quadraticCurveTo(0,-8,7,-12)}else if(mood==='focused'){ctx.moveTo(-6,-11);ctx.lineTo(6,-11)}else{ctx.arc(0,-14,7,.2,Math.PI-.2)}ctx.stroke();
if(now<waveUntil){ctx.strokeStyle='#9eeeff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(48,-8,9,-.9,.8);ctx.stroke()}
ctx.restore();
// holographic scan beam
const scanY=(t*1.5)%160+12;ctx.fillStyle='#66eaff12';ctx.fillRect(12,scanY,316,2);ctx.fillStyle='#8feeff35';ctx.fillRect(12,scanY,316,1);
if(boost>0){boost-=dt;ctx.fillStyle='#c7a7ff';ctx.font='bold 11px system-ui';ctx.fillText('✦ BOOST ACTIVE',12,18)}
if(boot>0){ctx.fillStyle='#83eaff';ctx.font='bold 10px system-ui';ctx.fillText('SYSTEM ONLINE',12,176);boot-=dt*.025}
if(easter>0){ctx.fillStyle='#f5b7ff';ctx.font='bold 12px system-ui';ctx.fillText('SECRET FRIEND MODE ✦',170,25);easter-=dt}
if(t>blinkAt&&blink<=0){blink=7;blinkAt=t+100+Math.random()*150}if(blink>0)blink-=dt;
}
for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.05*dt;p.life-=.025*dt;if(p.life<=0){particles.splice(i,1);continue}ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,2.2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
if(!powered){
ctx.fillStyle='#63758a';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('DISPLAY SLEEPING',170,102);ctx.textAlign='start';
}
document.getElementById('uptime').textContent=format(startUptime+(Date.now()-window.__startedAt)/1000);
requestAnimationFrame(draw)
}
function roundRect(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);g.fill();g.stroke()}
window.__startedAt=Date.now();
c.addEventListener('pointerdown',(ev)=>{if(!powered)return;jump=12;tilt=(Math.random()-.5)*.3;wave();const rect=c.getBoundingClientRect();const px=(ev.clientX-rect.left)/rect.width*340,py=(ev.clientY-rect.top)/rect.height*190;spawnSparkles(px,py,8);const now=Date.now();if(now-lastTap<650){easter=100;hint.textContent='You found my secret friend mode! ✨';spawnSparkles(170,95,30,'#f5b7ff');beep(990,.25,'triangle');addBond(2)}lastTap=now});
document.getElementById('wave').onclick=wave;
document.getElementById('boost').onclick=()=>{if(!powered)return;boost=55;jump=12;state.textContent='BOOSTED';hint.textContent='A little extra energy, coming right up! ⚡';spawnSparkles(170,95,18,'#c7a7ff');beep(330,.1,'sawtooth');beep(550,.15,'sawtooth');addBond(1);setTimeout(()=>{if(state.textContent==='BOOSTED')state.textContent='READY'},1100)};
document.getElementById('reset').onclick=()=>{t=0;jump=0;boost=0;tilt=0;particles=[];state.textContent=powered?'READY':'DISPLAY OFF';hint.textContent='Animations reset. Your little friend is ready.';if(powered)boot=1};
document.getElementById('power').onclick=powerToggle;
document.getElementById('compliment').onclick=compliment;
document.getElementById('joke').onclick=tellJoke;
document.getElementById('mute').onclick=()=>{muted=!muted;document.getElementById('mute').textContent=muted?'🔇':'🔊';if(!muted)beep(660,.1,'sine')};
document.getElementById('refresh').onclick=()=>{hint.textContent='Display refreshed. Run .alive again to measure a fresh server ping.';t=0;jump=8;boot=1;state.textContent=powered?'REFRESHED':'DISPLAY OFF'};
document.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>{setMood(b.dataset.mood);addBond(1)});
addBond(0);
document.getElementById('cpu').textContent=snapshot.cpuPercent+'% · '+snapshot.cores+' cores';
document.getElementById('ram').textContent=snapshot.rssMb+' MB RSS · '+snapshot.heapMb+' MB heap';
document.getElementById('ping').textContent=snapshot.pingMs===null?'Unavailable':'~'+snapshot.pingMs+' ms';
document.getElementById('version').textContent='v'+snapshot.version;
requestAnimationFrame(draw);
})();
</script></body></html>`
.replace('__BOT__', escapeHtml(bot))
.replace('__GREETING__', escapeHtml(greeting))
.replace('__UPTIME__', String(Math.max(0, Number(uptimeSeconds) || 0)))
.replace('__CPU__', String(snapshot.cpuPercent))
.replace('__RAM__', String(snapshot.rssMb))
.replace('__PING__', snapshot.pingMs === null ? 'N/A' : '~' + snapshot.pingMs + ' ms')
.replace('__VERSION__', escapeHtml(snapshot.version))
.replace('__SNAPSHOT__', data);
}

export default {
  name: 'alive',
  aliases: ['bot', 'isalive', 'status'],
  description: 'Shows an interactive live bot status mini-app',
  run: async (context) => {
    const { client, m, prefix } = context;
    client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    try {
      const uptimeSeconds = process.uptime();
      const snapshot = await getRuntimeSnapshot(client);
      const html = createAliveApp({
        bot: botname || 'UltraTech-MD',
        uptimeSeconds,
        greeting: getTimeGreeting(),
        snapshot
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
