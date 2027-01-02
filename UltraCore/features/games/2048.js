const HTML_APP = `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{margin:0;padding:12px;background:transparent;font-family:sans-serif;overflow:hidden}
.card{max-width:300px;margin:auto;padding:12px;border-radius:16px;background:#0b1224;color:#e8f6ff;text-align:center}
h1{font-size:15px;color:#23f7ff;margin:0 0 4px}#s{font-size:12px;margin-bottom:8px}
#g{display:grid;gap:4px;touch-action:none}
#g div{aspect-ratio:1;border-radius:5px;background:#16233f;display:flex;align-items:center;justify-content:center;font-weight:700}
button{margin:8px 3px 0;padding:8px 14px;border:0;border-radius:16px;background:#16233f;color:#bfefff}
</style></head><body><div class="card"><h1>2048</h1><div id="s"></div><div id="g"></div><div id="b"></div></div>
<script>(function(){
var G=document.getElementById('g'),S=document.getElementById('s'),B=document.getElementById('b'),c=[];
function grid(w,n,tap){G.style.gridTemplateColumns='repeat('+w+',1fr)';G.innerHTML='';c=[];for(var i=0;i<n;i++){var d=document.createElement('div');d.onclick=tap.bind(null,i);G.appendChild(d);c.push(d)}}
function btn(t,f){var x=document.createElement('button');x.textContent=t;x.onclick=f;B.appendChild(x)}

var b,score;
function add(){var e=[];b.forEach(function(x,i){if(!x)e.push(i)});if(e.length)b[e[Math.floor(Math.random()*e.length)]]=Math.random()<.9?2:4}
function lines(d){var o=[];for(var k=0;k<4;k++){var l=[];for(var j=0;j<4;j++)l.push(d<2?k*4+j:j*4+k);if(d%2)l.reverse();o.push(l)}return o}
function slide(a){var t=a.filter(Boolean),o=[],p=0;for(var i=0;i<t.length;i++){if(t[i]===t[i+1]){o.push(t[i]*2);p+=t[i]*2;i++}else o.push(t[i])}while(o.length<4)o.push(0);return[o,p]}
function move(d){var ch=false;lines(d).forEach(function(l){var r=slide(l.map(function(i){return b[i]}));l.forEach(function(i,j){if(b[i]!==r[0][j])ch=true;b[i]=r[0][j]});score+=r[1]});if(ch){add();draw()}}
function stuck(){return[0,1,2,3].every(function(d){return lines(d).every(function(l){var a=l.map(function(i){return b[i]});return slide(a)[0].join()===a.join()})})}
function draw(){c.forEach(function(d,i){d.textContent=b[i]||''});S.textContent=(stuck()?'No moves left. ':'')+'Score '+score}
function start(){b=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];score=0;add();add();draw()}
grid(4,16,function(){});
btn('Left',function(){move(0)});btn('Right',function(){move(1)});btn('Up',function(){move(2)});btn('Down',function(){move(3)});btn('New',start);start();
})();</script></body></html>`;

export default {
  name: '2048',
  description: 'Play a 2048 mini-app',
  run: async ({ client, m }) => {
    try {
      const { sendHtmlView } = await import('../../libraries/WABuilder.js');
      await sendHtmlView(client.sock || client, m.chat, HTML_APP, { quoted: m });
    } catch (error) {
      console.error(`2048 failed: ${error.message}`);
      await client.sendMessage(m.chat, { text: 'Mini-app could not render on this client.' }).catch(() => {});
    }
  }
};
