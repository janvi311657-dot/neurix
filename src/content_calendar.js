[Reading 62 lines from start (total: 62 lines, 0 remaining)]

const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const workstyle=require('./workstyle');
const file=path.join(__dirname,'data','content_calendar.json');
const platforms=new Set(['TikTok','Instagram','Instagram Reels','YouTube','YouTube Shorts','Facebook','LinkedIn','X','Pinterest','Threads']);
const statuses=new Set(['draft','ready','planned']);
function validLocalDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return false;
 const [date,time]=value.split('T'),[y,m,d]=date.split('-').map(Number),[hh,mm]=time.split(':').map(Number);
 const parsed=new Date(y,m-1,d,hh,mm);
 return parsed.getFullYear()===y&&parsed.getMonth()===m-1&&parsed.getDate()===d&&hh<24&&mm<60;
}
function validate(item){
 if(!item||typeof item!=='object'||Array.isArray(item))throw Error('Calendar item must be an object.');
 if(!workstyle.validId(item.clientId))throw Error('Browser profile ID is invalid.');
 if(typeof item.title!=='string'||!item.title.trim()||item.title.trim().length>120)throw Error('Title is required (max 120 characters).');
 if(!platforms.has(item.platform))throw Error('Choose a supported platform.');
 if(!validLocalDate(item.scheduledAt))throw Error('Choose a valid local date and time.');
 if(typeof item.caption!=='string'||item.caption.length>5000)throw Error('Caption must be 5000 characters or fewer.');
 if(typeof item.notes!=='string'||item.notes.length>500)throw Error('Notes must be 500 characters or fewer.');
 if(!statuses.has(item.status||'draft'))throw Error('Status must be draft, ready or planned.');
 return {id:item.id||crypto.randomUUID(),clientId:item.clientId,title:item.title.trim(),platform:item.platform,scheduledAt:item.scheduledAt,caption:item.caption.trim(),notes:item.notes.trim(),status:item.status||'draft',createdAt:item.createdAt||new Date().toISOString()};
}
function read(){
 if(!fs.existsSync(file))return [];
 let raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
 let rows;try{rows=JSON.parse(raw)}catch{throw Error('Calendar data is unreadable; refusing to overwrite it.');}
 if(!Array.isArray(rows))throw Error('Calendar data must be an array; refusing to overwrite it.');
 return rows.map(row=>validate(row));
}
function write(rows){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const temp=file+'.tmp';
 fs.writeFileSync(temp,JSON.stringify(rows,null,2)+'\n',{encoding:'utf8',flag:'w'});
 fs.renameSync(temp,file);
}
function list(clientId){
 if(!workstyle.validId(clientId))throw Error('Browser profile ID is invalid.');
 return read().filter(row=>row.clientId===clientId).sort((a,b)=>a.scheduledAt.localeCompare(b.scheduledAt));
}
function add(input){
 const item=validate(input),rows=read();
 if(rows.length>=300)throw Error('Calendar is full (300 items). Export or clear older plans before adding more.');
 rows.push(item);write(rows);return item;
}
function update(input){
 if(!input||typeof input.id!=='string'||!input.id.trim())throw Error('Calendar item ID is required.');
 if(!workstyle.validId(input.clientId))throw Error('Browser profile ID is invalid.');
 const rows=read(),index=rows.findIndex(row=>row.id===input.id&&row.clientId===input.clientId);
 if(index<0)throw Error('Content plan not found for this browser profile.');
 const item=validate({...input,id:rows[index].id,clientId:rows[index].clientId,createdAt:rows[index].createdAt});
 rows[index]=item;write(rows);return item;
}
function remove(input){
 if(!input||typeof input.id!=='string'||!input.id.trim())throw Error('Calendar item ID is required.');
 if(!workstyle.validId(input.clientId))throw Error('Browser profile ID is invalid.');
 const rows=read(),index=rows.findIndex(row=>row.id===input.id&&row.clientId===input.clientId);
 if(index<0)throw Error('Content plan not found for this browser profile.');
 rows.splice(index,1);write(rows);return true;
}
module.exports={list,add,update,remove,validate,validLocalDate};

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]