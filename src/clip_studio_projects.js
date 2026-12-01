[Reading 10 lines from start (total: 10 lines, 0 remaining)]

'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const FILE=path.join(__dirname,'data','clip_studio_projects.json');
function read(){try{const x=JSON.parse(fs.readFileSync(FILE,'utf8'));return Array.isArray(x)?x:[]}catch(e){if(e.code==='ENOENT')return [];throw new Error('Clip Studio project data could not be read safely.');}}
function save(items){fs.mkdirSync(path.dirname(FILE),{recursive:true});const tmp=FILE+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(items,null,2),{mode:0o600});fs.renameSync(tmp,FILE);}
function list(){return read().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
function add(data){const items=read(),now=new Date().toISOString(),item={id:data.id,title:String(data.title||'Untitled video').slice(0,180),originalName:String(data.originalName||'').slice(0,180),sourcePath:data.sourcePath,duration:Number(data.duration)||0,size:Number(data.size)||0,createdAt:now,updatedAt:now,status:'uploaded',sceneChanges:null,clips:[]};items.unshift(item);save(items);return item;}
function update(id,changes){const items=read(),i=items.findIndex(x=>x.id===id);if(i<0)throw new Error('Clip Studio project not found.');items[i]={...items[i],...changes,updatedAt:new Date().toISOString()};save(items);return items[i];}
function remove(id){const items=read(),i=items.findIndex(x=>x.id===id);if(i<0)throw new Error('Clip Studio project not found.');const item=items.splice(i,1)[0];save(items);return item;}
module.exports={list,add,update,remove};

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]