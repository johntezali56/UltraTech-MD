const HTML_APP = `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;padding:12px;background:transparent;font-family:sans-serif;overflow:hidden}
.card{max-width:300px;margin:auto;padding:12px;border-radius:16px;background:#0b1224;color:#e8f6ff;text-align:center}
h1{font-size:15px;color:#23f7ff;margin:0 0 4px}#s{font-size:12px;margin-bottom:8px}
#g{display:grid;gap:4px;touch-action:none}
#g div{aspect-ratio:1;border-radius:5px;background:#16233f;display:flex;align-items:center;justify-content:center;font-weight:700}
button{margin:8px 3px 0;padding:8px 14px;border:0;border-radius:16px;background:#16233f;color:#bfefff}
</style></head><body><div class="card"><h1>CONNECT FOUR</h1><div id="s"></div><div id="g"></div><div id="b"></div></div>
<script>(function(){
var G=document.getElementById('g'),S=document.getElementById('s'),B=document.getElementById('b'),c=[];
function grid(w,n,tap){G.style.gridTemplateColumns='repeat('+w+',1fr)';G.innerHTML='';c=[];for(var i=0;i<n;i++){var d=document.createElement('div');d.onclick=tap.bind(null,i);G.appendChild(d);c.push(d)}}
function btn(t,f){var x=document.createElement('button');x.textContent=t;x.onclick=f;B.appendChild(x)}

var b,turn,over,two=false,run=0;
function row(col){for(var r=5;r>=0;r--)if(!b[r*7+col])return r;return-1}
function win(p){var D=[[1,0],[0,1],[1,1],[1,-1]];for(var r=0;r<6;r++)for(var x=0;x<7;x++)for(var k=0;k<4;k++){var n=0;while(n<4){var y=r+D[k][1]*n,z=x+D[k][0]*n;if(y<0||y>5||z<0||z>6||b[y*7+z]!==p)break;n++}if(n===4)return true}return false}
function draw(t){c.forEach(function(d,i){d.style.background=b[i]===1?'#ff56d0':b[i]===2?'#ffd34d':'#16233f'});S.textContent=t||(two?(turn===1?'Pink':'Yellow')+' to move':'Your move')}
function place(col){var r=row(col);if(r<0||over)return;b[r*7+col]=turn;if(win(turn)){over=true;draw((turn===1?'Pink':'Yellow')+' wins');return}if(b.every(Boolean)){over=true;draw('Draw');return}turn=3-turn;draw()}
function bot(){var free=[0,1,2,3,4,5,6].filter(function(x){return row(x)>=0});for(var p=2;p>=1;p--)for(var i=0;i<free.length;i++){var at=row(free[i])*7+free[i];b[at]=p;var w=win(p);b[at]=0;if(w)return place(free[i])}place(free[Math.floor(Math.random()*free.length)])}
function tap(i){if(!two&&turn===2)return;var was=turn;place(i%7);if(!two&&!over&&turn!==was){var r=run;setTimeout(function(){if(r===run)bot()},300)}}
function start(t){run++;two=t;b=[];for(var i=0;i<42;i++)b.push(0);turn=1;over=false;draw()}
grid(7,42,tap);btn('Vs bot',function(){start(false)});btn('2 players',function(){start(true)});start(false);
})();</script></body></html>`;

export default {
  name: 'connect4',
  description: 'Play Connect Four against the bot or a friend',
  run: async ({ client, m }) => {
    try {
      const { sendHtmlView } = await import('../../libraries/WABuilder.js');
      await sendHtmlView(client.sock || client, m.chat, HTML_APP, { quoted: m });
    } catch (error) {
      console.error(`CONNECT FOUR failed: ${error.message}`);
      await client.sendMessage(m.chat, { text: 'Mini-app could not render on this client.' }).catch(() => {});
    }
  }
};
