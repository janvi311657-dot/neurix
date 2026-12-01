// NEURIX Social Growth: local campaign planner and manual results tracker.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const file=path.join(__dirname,'data','social_campaigns.json');
function load(){
 let raw;
 try{raw=fs.readFileSync(file,'utf8')}catch(e){if(e.code==='ENOENT')return [];throw new Error('Could not read saved campaign records; existing data was left untouched.');}
 let items;
 if(raw.charCodeAt(0)===0xFEFF)raw=raw.slice(1);
 try{items=JSON.parse(raw)}catch{throw new Error('Saved campaign records are corrupted; refusing to overwrite them.');}
 if(!Array.isArray(items))throw new Error('Saved campaign records have an invalid format; refusing to overwrite them.');
 const platforms=['TikTok','YouTube','Instagram','Facebook'];
 const goals=['Views','Reach','Engagement','Followers','Website clicks'];
 const metricFields=['budget','spent','views','reach','clicks','followers'],ids=new Set();
 for(let i=0;i<items.length;i++){
  const item=items[i];
  if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.id!=='string'||!item.id.trim()||ids.has(item.id)||typeof item.createdAt!=='string'||!Number.isFinite(Date.parse(item.createdAt))||!platforms.includes(item.platform)||!goals.includes(item.goal)||typeof item.title!=='string'||!item.title.trim()||item.title.length>100||(item.country!==undefined&&(typeof item.country!=='string'||item.country.length>60))||(item.notes!==undefined&&(typeof item.notes!=='string'||item.notes.length>500)))
   throw new Error('Saved campaign record '+(i+1)+' has an invalid shape or duplicate ID; refusing to overwrite it.');
  ids.add(item.id);
  for(const field of metricFields)if(typeof item[field]!=='number'||!Number.isFinite(item[field])||item[field]<0||item[field]>1000000000)
   throw new Error('Saved campaign record '+(i+1)+' has invalid metrics; refusing to overwrite it.');
 }
 return items;
}
function save(items){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const temp=file+'.tmp';
 try{fs.writeFileSync(temp,JSON.stringify(items,null,2),'utf8');fs.renameSync(temp,file);}
 catch(e){try{fs.rmSync(temp,{force:true})}catch{};throw new Error('Could not safely save campaign records. Existing records were not intentionally replaced.');}
}
function clean(s,n=120){return String(s||'').trim().slice(0,n)}
function list(){return load()}
function add(d){
 const platforms=['TikTok','YouTube','Instagram','Facebook'];
 const goals=['Views','Reach','Engagement','Followers','Website clicks'];
 const platform=clean(d.platform,20),goal=clean(d.goal,30),title=clean(d.title,100);
 if(!platforms.includes(platform)||!goals.includes(goal)||!title)throw Error('Platform, campaign name or goal is invalid.');
 const num=(v)=>{const n=Number(v||0);if(!Number.isFinite(n)||n<0||n>1000000000)throw Error('Metrics must be non-negative numbers.');return n};
 const item={id:crypto.randomUUID(),createdAt:new Date().toISOString(),platform,goal,title,country:clean(d.country,60),budget:num(d.budget),spent:num(d.spent),views:num(d.views),reach:num(d.reach),clicks:num(d.clicks),followers:num(d.followers),notes:clean(d.notes,500)};
 const items=load();items.unshift(item);save(items.slice(0,500));return item;
}
module.exports={list,add};

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]