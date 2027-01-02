const HTML_APP = `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;padding:12px;background:transparent;font-family:sans-serif;overflow:hidden}
.card{max-width:300px;margin:auto;padding:12px;border-radius:16px;background:#0b1224;color:#e8f6ff;text-align:center}
h1{font-size:15px;color:#23f7ff;margin:0 0 4px}#s{font-size:12px;margin-bottom:8px}
#g{display:grid;gap:4px;touch-action:none}
#g div{aspect-ratio:1;border-radius:5px;background:#16233f;display:flex;align-items:center;justify-content:center;font-weight:700}
button{margin:8px 3px 0;padding:8px 14px;border:0;border-radius:16px;background:#16233f;color:#bfefff}
</style></head><body><div class="card"><h1>NEON SNAKE</h1><div id="s"></div><div id="g"></div><div id="b"></div></div>
<script>(function(){
var G=document.getElementById('g'),S=document.getElementById('s'),B=document.getElementById('b'),c=[];
function grid(w,n,tap){G.style.gridTemplateColumns='repeat('+w+',1fr)';G.innerHTML='';c=[];for(var i=0;i<n;i++){var d=document.createElement('div');d.onclick=tap.bind(null,i);G.appendChild(d);c.push(d)}}
function btn(t,f){var x=document.createElement('button');x.textContent=t;x.onclick=f;B.appendChild(x)}

var N=12,body,dir,food,dead,score,timer;
function food_(){do{food=Math.floor(Math.random()*N*N)}while(body.indexOf(food)>=0)}
function draw(){c.forEach(function(d,i){d.style.background=i===food?'#ff56d0':body.indexOf(i)>=0?'#23f7ff':'#16233f'});S.textContent=(dead?'Game over. ':'')+'Score '+score}
function step(){var h=body[0],x=h%N+dir[0],y=Math.floor(h/N)+dir[1],n=y*N+x;if(x<0||y<0||x>=N||y>=N||body.indexOf(n)>=0){dead=true;clearInterval(timer)}else{body.unshift(n);if(n===food){score++;food_()}else body.pop()}draw()}
function start(){clearInterval(timer);body=[65,64];dir=[1,0];dead=false;score=0;food_();draw();timer=setInterval(step,220)}
function turn(x,y){if(x!==-dir[0]||y!==-dir[1])dir=[x,y]}
grid(N,N*N,function(){});
btn('Left',function(){turn(-1,0)});btn('Up',function(){turn(0,-1)});btn('Down',function(){turn(0,1)});btn('Right',function(){turn(1,0)});btn('New',start);start();
})();</script></body></html>`;

export default {
  name: 'snake',
  description: 'Play a snake mini-app',
  run: async ({ client, m }) => {
    try {
      const { sendHtmlView } = await import('../../libraries/WABuilder.js');
      await sendHtmlView(client.sock || client, m.chat, HTML_APP, { quoted: m });
    } catch (error) {
      console.error(`NEON SNAKE failed: ${error.message}`);
      await client.sendMessage(m.chat, { text: 'Mini-app could not render on this client.' }).catch(() => {});
    }
  }
};
