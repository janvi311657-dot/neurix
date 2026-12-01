
const views=[...document.querySelectorAll('.view')],nav=[...document.querySelectorAll('.nav button')],toast=document.querySelector('#toast');
function show(id){views.forEach(v=>v.classList.toggle('active',v.id===id));nav.forEach(n=>n.classList.toggle('active',n.dataset.view===id));document.querySelector('#topTitle').textContent=({home:'Home',projects:'My Projects',settings:'Settings',video:'Create a video',image:'Create an image',voice:'Create a voiceover',pc:'Control my PC'})[id]||'Home';window.scrollTo(0,0)}
nav.forEach(n=>n.onclick=()=>show(n.dataset.view));
document.querySelectorAll('[data-create]').forEach(b=>b.onclick=()=>show(b.dataset.create));
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>show('home'));
document.querySelector('#goPrompt').onclick=()=>{const p=document.querySelector('#mainPrompt').value.trim();if(!p){toastMsg('Pehle apna idea likho ya mic se bolo.');return;}let t='video';if(/\b(image|picture|thumbnail|logo|poster)\b/i.test(p))t='image';else if(/\b(voice|voiceover|narration|audio)\b/i.test(p))t='voice';else if(/\b(open|kholo|khol do|computer|pc)\b/i.test(p))t='pc';show(t);const field=document.querySelector('#'+t+'Prompt');if(field)field.value=p;else if(t==='pc')document.querySelector('#pcCommand').value=p;};
function toastMsg(s){toast.textContent=s;toast.style.display='block';setTimeout(()=>toast.style.display='none',2800)}
async function health(){try{const r=await fetch('/health');const d=await r.json();document.querySelector('#status').textContent='Your PC is connected';}catch(e){document.querySelector('#status').textContent='PC offline'}}
health();
async function runPc(){const c=document.querySelector('#pcCommand').value;const out=document.querySelector('#commandResult');out.textContent='Working…';try{const r=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:c})});const d=await r.json();out.textContent=d.message;}catch(e){out.textContent='PC service is not responding.'}}
document.querySelector('#runCommand').onclick=runPc;document.querySelector('#pcCommand').addEventListener('keydown',e=>{if(e.key==='Enter')runPc()});
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const mic=document.querySelector('#mainMic');
if(SR){const rec=new SR();rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=1;mic.onclick=()=>{try{rec.start();mic.classList.add('listening');toastMsg('Listening… bolo.')}catch(e){toastMsg('Microphone already active.')}};rec.onresult=e=>{document.querySelector('#mainPrompt').value=e.results[0][0].transcript;mic.classList.remove('listening');};rec.onerror=e=>{mic.classList.remove('listening');toastMsg('Microphone error: '+e.error)};rec.onend=()=>mic.classList.remove('listening');}
else{mic.onclick=()=>toastMsg('Voice input is unavailable in this browser. Try Microsoft Edge.');}

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]