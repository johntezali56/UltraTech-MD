const HTML_APP = `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;padding:12px;background:transparent;font-family:sans-serif;overflow:hidden}
.card{max-width:300px;margin:auto;padding:12px;border-radius:16px;background:#0b1224;color:#e8f6ff;text-align:center}
h1{font-size:15px;color:#23f7ff;margin:0 0 4px}#s{font-size:12px;margin-bottom:8px}
#g{display:grid;gap:4px;touch-action:none}
#g div{aspect-ratio:1;border-radius:5px;background:#16233f;display:flex;align-items:center;justify-content:center;font-weight:700}
button{margin:8px 3px 0;padding:8px 14px;border:0;border-radius:16px;background:#16233f;color:#bfefff}
</style></head><body><div class="card"><h1>MEMORY MATCH</h1><div id="s"></div><div id="g"></div><div id="b"></div></div>
<script>(function(){
var G=document.getElementById('g'),S=document.getElementById('s'),B=document.getElementById('b'),c=[];
function grid(w,n,tap){G.style.gridTemplateColumns='repeat('+w+',1fr)';G.innerHTML='';c=[];for(var i=0;i<n;i++){var d=document.createElement('div');d.onclick=tap.bind(null,i);G.appendChild(d);c.push(d)}}
function btn(t,f){var x=document.createElement('button');x.textContent=t;x.onclick=f;B.appendChild(x)}

var v,open,done,moves,lock,run=0;
function draw(){c.forEach(function(d,i){var up=done[i]||open.indexOf(i)>=0;d.textContent=up?v[i]:'?'});S.textContent=done.filter(Boolean).length===16?'Solved in '+moves+' moves':'Moves '+moves}
function tap(i){if(lock||done[i]||open.indexOf(i)>=0)return;open.push(i);if(open.length===2){moves++;var a=open[0],b=open[1];if(v[a]===v[b]){done[a]=done[b]=true;open=[]}else{lock=true;var r=run;setTimeout(function(){if(r!==run)return;open=[];lock=false;draw()},700)}}draw()}
function start(){run++;v='AABBCCDDEEFFGGHH'.split('').sort(function(){return Math.random()-.5});open=[];done=[];moves=0;lock=false;draw()}
grid(4,16,tap);btn('New',start);start();
})();</script></body></html>`;

export default {
  name: 'pairs',
  description: 'Play a card matching mini-app',
  run: async ({ client, m }) => {
    try {
      const { sendHtmlView } = await import('../../libraries/WABuilder.js');
      await sendHtmlView(client.sock || client, m.chat, HTML_APP, { quoted: m });
    } catch (error) {
      console.error(`MEMORY MATCH failed: ${error.message}`);
      await client.sendMessage(m.chat, { text: 'Mini-app could not render on this client.' }).catch(() => {});
    }
  }
};
