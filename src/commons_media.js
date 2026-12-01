[Reading 66 lines from start (total: 66 lines, 0 remaining)]

// Wikimedia Commons video-only discovery and licensed local download for NEURIX.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const API='https://commons.wikimedia.org/w/api.php';
const MAX_FILE_BYTES=200*1024*1024, TTL_MS=30*60*1000;
const cache=new Map(),downloaded=new Map();
function plain(value){return String(value?.value??value??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();}
function allowedLicense(name){
 const s=String(name||'').toLowerCase();
 if(!s)return false;
 if(s.includes('public domain')||s.includes('cc0')||s==='pd')return true;
 if(/\b(nc|nd)\b|non.?commercial|no.?derivatives/.test(s))return false;
 return /cc by(?:-sa)?(?:\s|$|-)/.test(s)||/creative commons attribution(?:-sharealike)?/.test(s);
}
function videoFile(page,info){
 const mime=String(info.mime||'').toLowerCase(),ext=path.extname(String(page.title||'')).toLowerCase();
 const supported=['.mp4','.webm','.mov','.mkv'];
 return supported.includes(ext)&&(!mime||mime.startsWith('video/'));
}
async function searchVideos(query,fetchImpl=fetch){
 const q=String(query||'').trim();
 if(q.length<2||q.length>120)throw new Error('Search words must be 2–120 characters.');
 const url=new URL(API);
 Object.entries({action:'query',format:'json',formatversion:'2',generator:'search',gsrnamespace:'6',gsrlimit:'20',gsrsearch:'filetype:video '+q,prop:'imageinfo',iiprop:'url|size|mime|mediatype|extmetadata',iiurlwidth:'360',iiextmetadatalanguage:'en'}).forEach(([k,v])=>url.searchParams.set(k,v));
 const response=await fetchImpl(url.toString(),{headers:{'User-Agent':'NEURIX-PersonalAI/0.16 (Wikimedia Commons video search)'},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('Wikimedia Commons search failed (HTTP '+response.status+').');
 const data=await response.json();
 const pages=Array.isArray(data?.query?.pages)?data.query.pages:Object.values(data?.query?.pages||{});
 const now=Date.now(),results=[];
 for(const page of pages){
  const info=page.imageinfo?.[0]||{},meta=info.extmetadata||{};
  const license=plain(meta.LicenseShortName);
  if(!videoFile(page,info)||!allowedLicense(license)||!info.url||!/^https:\/\/upload\.wikimedia\.org\//i.test(info.url))continue;
  const size=Number(info.size||0);
  if(!Number.isFinite(size)||size<=0||size>MAX_FILE_BYTES)continue;
  const id=crypto.randomUUID();
  const item={id,title:String(page.title||'').replace(/^File:/,''),descriptionUrl:String(page.descriptionurl||'https://commons.wikimedia.org/wiki/'+encodeURIComponent(page.title||'')),thumbnailUrl:String(info.thumburl||''),url:info.url,mime:String(info.mime||''),size,duration:Number(info.duration||0),license,licenseUrl:plain(meta.LicenseUrl),artist:plain(meta.Artist),credit:plain(meta.Credit),description:plain(meta.ImageDescription),attributionRequired:plain(meta.AttributionRequired)};
  cache.set(id,{item,expires:now+TTL_MS});results.push({...item,url:undefined});
  if(results.length>=12)break;
 }
 for(const [key,value] of cache)if(value.expires<now)cache.delete(key);
 return {source:'Wikimedia Commons',query:q,results,notice:'Video files only. Reuse filter allows Public Domain, CC0, CC BY and CC BY-SA; NC and ND licenses are excluded. Review the original file page and comply with its attribution/share-alike terms before publishing.'};
}
async function downloadVideo(id,rootDir=path.join(__dirname,'renders','commons_assets'),fetchImpl=fetch){
 const entry=cache.get(String(id));
 if(!entry||entry.expires<Date.now())throw new Error('Search result expired. Search for the video again.');
 const item=entry.item;
 const prior=downloaded.get(String(id));
 if(prior&&fs.existsSync(prior))return {path:prior,folder:path.dirname(prior),title:item.title,license:item.license,alreadyDownloaded:true};
 if(!/^https:\/\/upload\.wikimedia\.org\//i.test(item.url)||!allowedLicense(item.license)||item.size>MAX_FILE_BYTES)throw new Error('Download blocked: source host, file size or reuse license is not approved.');
 fs.mkdirSync(rootDir,{recursive:true});
 const response=await fetchImpl(item.url,{headers:{'User-Agent':'NEURIX-PersonalAI/0.16 (licensed Commons media download)'},signal:AbortSignal.timeout(90000)});
 if(!response.ok)throw new Error('Video download failed (HTTP '+response.status+').');
 const bytes=Buffer.from(await response.arrayBuffer());
 if(!bytes.length||bytes.length>MAX_FILE_BYTES)throw new Error('Downloaded video is empty or exceeds the 200 MB safety limit.');
 if(item.size&&bytes.length!==item.size)throw new Error('Downloaded file size did not match Commons metadata; file was not saved.');
 const ext=path.extname(item.title).toLowerCase();
 if(!['.mp4','.webm','.mov','.mkv'].includes(ext))throw new Error('Unsupported video file extension.');
 const stem=path.basename(item.title,ext).normalize('NFKC').replace(/[^\p{L}\p{N}_-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,72)||'commons_video';
 const target=path.join(rootDir,stem+'_'+crypto.randomBytes(3).toString('hex')+ext);
 fs.writeFileSync(target,bytes,{flag:'wx'});
 const attribution=['Title: '+item.title,'Author: '+(item.artist||item.credit||'Not stated in machine-readable metadata'),'License: '+item.license,'License URL: '+(item.licenseUrl||'See source page'),'Source page: '+item.descriptionUrl,'Downloaded: '+new Date().toISOString(),'Before reuse: check the source page and satisfy the exact license conditions.'].join('\r\n');
 fs.appendFileSync(path.join(rootDir,'ATTRIBUTION.txt'),attribution+'\r\n\r\n','utf8');
 downloaded.set(String(id),target);
 return {path:target,folder:rootDir,title:item.title,license:item.license,alreadyDownloaded:false};
}
module.exports={searchVideos,downloadVideo,allowedLicense};

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]