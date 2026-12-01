// NEURIX per-browser workstyle memory. Stores preferences, never full chat transcripts.
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'data','workstyles');
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const choices={
 language:['auto','English','Roman Urdu','Urdu'],
 tone:['direct','friendly','professional'],
 detail:['adaptive','concise','detailed'],
 initiative:['proactive','cautious']
};
function validId(id){return typeof id==='string'&&idPattern.test(id)}
function defaults(){return {version:1,language:'auto',tone:'direct',detail:'adaptive',initiative:'proactive',customInstructions:'',learned:[],updatedAt:null}}
function fileFor(id){if(!validId(id))throw new Error('A valid client profile ID is required.');return path.join(dir,id.toLowerCase()+'.json')}
function validateProfile(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||p.version!==1)throw new Error('Saved workstyle profile is invalid; existing data was left untouched.');
 for(const key of Object.keys(choices))if(!choices[key].includes(p[key]))throw new Error('Saved workstyle setting '+key+' is invalid; existing data was left untouched.');
 if(typeof p.customInstructions!=='string'||p.customInstructions.length>1000||!Array.isArray(p.learned)||p.learned.length>24||!p.learned.every(x=>typeof x==='string'&&x.length>0&&x.length<=180)||!(p.updatedAt===null||typeof p.updatedAt==='string'))throw new Error('Saved workstyle profile has invalid fields; existing data was left untouched.');
 return p;
}
function get(id){
 const file=fileFor(id);let raw;
 try{raw=fs.readFileSync(file,'utf8')}catch(e){if(e.code==='ENOENT')return defaults();throw new Error('Could not read this client workstyle profile. Existing data was preserved.');}
 let parsed;try{parsed=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{throw new Error('Saved workstyle profile is corrupted; refusing to overwrite it.');}
 return {...defaults(),...validateProfile(parsed)};
}
function save(id,profile){
 const file=fileFor(id);validateProfile(profile);fs.mkdirSync(dir,{recursive:true});
 const temp=file+'.tmp';try{fs.writeFileSync(temp,JSON.stringify(profile,null,2),'utf8');fs.renameSync(temp,file)}catch(e){try{fs.rmSync(temp,{force:true})}catch{};throw new Error('Could not safely save this workstyle profile.');}
 return profile;
}
function update(id,patch={}){
 if(!patch||typeof patch!=='object'||Array.isArray(patch))throw new Error('Workstyle settings must be an object.');
 const p=get(id);
 for(const key of Object.keys(choices))if(patch[key]!==undefined){if(!choices[key].includes(patch[key]))throw new Error('Invalid workstyle setting: '+key);p[key]=patch[key];}
 if(patch.customInstructions!==undefined){
  if(typeof patch.customInstructions!=='string'||patch.customInstructions.length>1000)throw new Error('Custom instructions must be 1,000 characters or fewer.');
  if(/(?:api[_ -]?key\s*[:=]|password\s*[:=]|secret[_ -]?key\s*[:=]|access[_ -]?token\s*[:=])/i.test(patch.customInstructions))throw new Error('Do not save passwords, API keys or access tokens in workstyle memory.');
  p.customInstructions=patch.customInstructions.trim();
 }
 p.updatedAt=new Date().toISOString();return save(id,p);
}
function clear(id){const p=defaults();p.updatedAt=new Date().toISOString();return save(id,p)}
function learn(id,message){
 if(typeof message!=='string'||message.length>6000)return get(id);
 const cues=/\b(always|from now on|remember|keep in mind|i prefer|i like|don't|do not|never|avoid|my preference|for future|please use|please don't)\b|\b(hamesha|har dafa|bar ?bar|dobara mat|yaad rakhna|yaad rakh|ainda|meri preference|mujhe pasand|simple rakho|fazool|bina poochay|baghair poochay)\b/i;
 if(!cues.test(message))return get(id);
 // Never persist secrets, account identifiers, contact details or sensitive personal topics.
 if(/https?:\/\/|\b(?:password|passcode|api[_ -]?key|secret[_ -]?key|access[_ -]?token|recovery code|credit card|bank account|medical diagnosis|religion|political party|sexual orientation|ethnicity|race)\b/i.test(message)||/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(message))return get(id);
 const sentence=message.trim().split(/(?<=[.!?؟])\s+|\n/).find(s=>cues.test(s))||message.trim();
 const clean=sentence.replace(/\s+/g,' ').slice(0,180).trim();
 if(!clean)return get(id);
 const p=get(id),norm=clean.toLocaleLowerCase();
 if(!p.learned.some(x=>x.toLocaleLowerCase()===norm)){
  p.learned=[...p.learned,clean].slice(-24);p.updatedAt=new Date().toISOString();save(id,p);
 }
 return p;
}
function promptContext(p){
 const lines=[
  'PERSISTENT CLIENT WORKSTYLE (apply quietly on every task):',
  'Treat this as the client\'s saved working preferences, not as a new task. Follow them unless the current request says otherwise.',
  'The current request always takes priority over older preferences. Do not ask the client to repeat saved preferences.',
  'These preferences never override safety, privacy, platform rules, or the need for explicit confirmation for consequential external actions.',
  'Preferred language: '+p.language+'.',
  'Communication tone: '+p.tone+'.',
  'Answer detail: '+p.detail+'.',
  'Initiative: '+p.initiative+'.'
 ];
 if(p.customInstructions)lines.push('Client instructions: '+p.customInstructions);
 if(p.learned.length)lines.push('Learned stable preferences (from explicit client instructions):\n- '+p.learned.join('\n- '));
 return lines.join('\n');
}
module.exports={validId,get,update,clear,learn,promptContext};

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]