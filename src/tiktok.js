// TikTok Login Kit Desktop + Content Posting API scaffold for NEURIX.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const DEFAULT_REDIRECT='http://127.0.0.1:8765/tiktok/callback';
const AUTHORIZE='https://www.tiktok.com/v2/auth/authorize/';
const TOKEN='https://open.tiktokapis.com/v2/oauth/token/';
const API='https://open.tiktokapis.com';
const sessions=new Map();
function config(){
 const clientKey=String(process.env.TIKTOK_CLIENT_KEY||'').trim();
 const clientSecret=String(process.env.TIKTOK_CLIENT_SECRET||'').trim();
 const redirectUri=String(process.env.TIKTOK_REDIRECT_URI||DEFAULT_REDIRECT).trim();
 let u;try{u=new URL(redirectUri)}catch{throw new Error('TIKTOK_REDIRECT_URI is not a valid URL.')}
 if(!['http:','https:'].includes(u.protocol)||!['127.0.0.1','localhost'].includes(u.hostname)||!u.port||u.search||u.hash)throw new Error('TikTok Desktop redirect URI must be a registered static localhost/127.0.0.1 URI with a port and no query or fragment.');
 if(u.pathname!=='/tiktok/callback')throw new Error('Register the redirect path exactly as /tiktok/callback.');
 return {clientKey,clientSecret,redirectUri,missing:[...(!clientKey?['TIKTOK_CLIENT_KEY']:[]),...(!clientSecret?['TIKTOK_CLIENT_SECRET']:[])]};
}
function tokenPath(){const root=process.env.APPDATA||path.join(process.env.USERPROFILE||require('os').homedir(),'AppData','Roaming');return path.join(root,'NEURIX','tiktok_tokens.json');}
function readTokens(){try{return JSON.parse(fs.readFileSync(tokenPath(),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw new Error('TikTok token store is unreadable. Disconnect/repair it locally before reconnecting.');}}
function saveTokens(tokens){
 const target=tokenPath(),dir=path.dirname(target);fs.mkdirSync(dir,{recursive:true});
 const tmp=target+'.'+crypto.randomBytes(5).toString('hex')+'.tmp';
 fs.writeFileSync(tmp,JSON.stringify(tokens,null,2),{encoding:'utf8',flag:'wx',mode:0o600});
 fs.renameSync(tmp,target);
}
function status(){
 let c;try{c=config()}catch(e){return {configured:false,connected:false,error:e.message,missing:[]}}
 let tokens=null,tokenError=null;try{tokens=readTokens()}catch(e){tokenError=e.message}
 return {configured:c.missing.length===0,connected:!!(tokens?.refresh_token||tokens?.access_token),scopes:tokens?.scope||'',expiresAt:tokens?.expires_at||null,missing:c.missing,tokenError};
}
function createCodeChallenge(verifier){return crypto.createHash('sha256').update(String(verifier)).digest('base64url');}
function beginAuthorization(){
 const c=config();if(c.missing.length)throw new Error('TikTok Developer app credentials are missing: '+c.missing.join(', ')+'. Add them as local Windows environment variables and restart NEURIX.');
 for(const [key,value] of sessions)if(Date.now()-value.createdAt>5*60*1000)sessions.delete(key);
 const state=crypto.randomBytes(32).toString('hex');
 const verifier=crypto.randomBytes(48).toString('base64url').slice(0,64);
 const challenge=createCodeChallenge(verifier);
 sessions.set(state,{verifier,createdAt:Date.now()});
 const url=new URL(AUTHORIZE);
 for(const [k,v] of Object.entries({client_key:c.clientKey,response_type:'code',scope:'user.info.basic,video.publish',redirect_uri:c.redirectUri,state,code_challenge:challenge,code_challenge_method:'S256'}))url.searchParams.set(k,v);
 return {url:url.toString(),stateExpiresInSeconds:300,scopes:['user.info.basic','video.publish']};
}
async function parseResponse(response,label){
 let data;try{data=await response.json()}catch{throw new Error(label+' returned a non-JSON response (HTTP '+response.status+').')}
 if(!response.ok||data?.error?.code&&data.error.code!=='ok')throw new Error(String(data?.error?.message||data?.message||label+' failed (HTTP '+response.status+').').slice(0,500));
 return data;
}
async function completeAuthorization(searchParams,fetchImpl=fetch){
 const c=config(),state=String(searchParams.get('state')||''),entry=sessions.get(state);
 if(!entry||Date.now()-entry.createdAt>5*60*1000){sessions.delete(state);throw new Error('TikTok authorization state is missing, expired or does not match. Start Connect again.')}
 sessions.delete(state);
 if(searchParams.get('error'))throw new Error('TikTok authorization was declined or failed: '+String(searchParams.get('error_description')||searchParams.get('error')).slice(0,250));
 const code=String(searchParams.get('code')||'');if(!code)throw new Error('TikTok did not return an authorization code.');
 const form=new URLSearchParams({client_key:c.clientKey,client_secret:c.clientSecret,code,grant_type:'authorization_code',redirect_uri:c.redirectUri,code_verifier:entry.verifier});
 const response=await fetchImpl(TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form.toString(),signal:AbortSignal.timeout(20000)});
 const data=await parseResponse(response,'TikTok token exchange');
 const d=data.data||data;
 if(!d.access_token||!d.refresh_token||!d.open_id)throw new Error('TikTok token response did not contain the required account tokens.');
 const scopes=String(d.scope||searchParams.get('scopes')||'').split(/[\s,]+/).filter(Boolean);
 if(!scopes.includes('video.publish'))throw new Error('TikTok account/app did not grant video.publish. Approve that scope in the developer portal and user consent, then connect again.');
 const tokens={access_token:d.access_token,refresh_token:d.refresh_token,open_id:d.open_id,scope:scopes.join(','),expires_at:Date.now()+Number(d.expires_in||86400)*1000,refresh_expires_at:Date.now()+Number(d.refresh_expires_in||31536000)*1000,display_name:'',updated_at:new Date().toISOString()};
 saveTokens(tokens);
 return {connected:true,openId:tokens.open_id,scopes:tokens.scope};
}
async function accessToken(fetchImpl=fetch){
 const c=config();if(c.missing.length)throw new Error('TikTok Developer app credentials are not configured.');
 const tokens=readTokens();if(!tokens?.refresh_token)throw new Error('Connect a TikTok account first.');
 if(Number(tokens.expires_at)>Date.now()+60000)return tokens.access_token;
 if(Number(tokens.refresh_expires_at)&&Number(tokens.refresh_expires_at)<Date.now()+60000)throw new Error('TikTok refresh token expired. Disconnect and connect the account again.');
 const form=new URLSearchParams({client_key:c.clientKey,client_secret:c.clientSecret,grant_type:'refresh_token',refresh_token:tokens.refresh_token});
 const response=await fetchImpl(TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form.toString(),signal:AbortSignal.timeout(20000)});
 const data=await parseResponse(response,'TikTok token refresh'),d=data.data||data;
 if(!d.access_token)throw new Error('TikTok did not return a refreshed access token.');
 tokens.access_token=d.access_token;tokens.expires_at=Date.now()+Number(d.expires_in||86400)*1000;
 if(d.refresh_token)tokens.refresh_token=d.refresh_token;
 if(d.refresh_expires_in)tokens.refresh_expires_at=Date.now()+Number(d.refresh_expires_in)*1000;
 tokens.updated_at=new Date().toISOString();saveTokens(tokens);return tokens.access_token;
}
async function apiPost(endpoint,body,fetchImpl=fetch){
 const token=await accessToken(fetchImpl);
 const response=await fetchImpl(API+endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 return parseResponse(response,'TikTok API');
}
async function creatorInfo(fetchImpl=fetch){
 const result=await apiPost('/v2/post/publish/creator_info/query/',{},fetchImpl);
 const d=result.data||{};return {username:d.creator_username||'',nickname:d.creator_nickname||'',privacyLevels:Array.isArray(d.privacy_level_options)?d.privacy_level_options:[],maxDuration:Number(d.max_video_post_duration_sec||0),commentDisabled:!!d.comment_disabled,duetDisabled:!!d.duet_disabled,stitchDisabled:!!d.stitch_disabled};
}
function inspectVideo(filePath,rendersDir){
 const candidate=path.resolve(filePath),renderRoot=path.resolve(rendersDir);
 if(!fs.existsSync(candidate))throw new Error('Selected TikTok MP4 was not found.');
 const file=fs.realpathSync(candidate),root=fs.realpathSync(renderRoot),rel=path.relative(root,file);
 if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw new Error('Choose a rendered video from the NEURIX renders folder only.');
 if(path.extname(file).toLowerCase()!=='.mp4'||!fs.existsSync(file)||!fs.statSync(file).isFile())throw new Error('TikTok posting requires an existing MP4 render.');
 const meta=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height','-show_entries','format=duration,size','-of','json',file],{encoding:'utf8',windowsHide:true,timeout:15000}));
 const stream=meta.streams?.[0]||{},duration=Number(meta.format?.duration),size=Number(meta.format?.size||fs.statSync(file).size);
 if(stream.codec_name!=='h264'||stream.width!==1080||stream.height!==1920)throw new Error('TikTok upload requires a verified H.264 1080×1920 NEURIX export.');
 if(!Number.isFinite(duration)||duration<15||duration>20.5)throw new Error('TikTok upload requires a 15–20 second NEURIX export.');
 if(!Number.isFinite(size)||size<=0||size>4*1024*1024*1024)throw new Error('Video size is empty or exceeds the 4 GB posting limit.');
 return {file,size,duration};
}
function uploadPlan(size){if(!Number.isSafeInteger(size)||size<=0)throw new Error('Invalid TikTok upload size.');const chunkSize=size<=64*1024*1024?size:64*1024*1024,totalChunks=size<=64*1024*1024?1:Math.floor(size/chunkSize);if(totalChunks<1||totalChunks>1000)throw new Error('TikTok upload requires between 1 and 1000 chunks.');return {chunkSize,totalChunks};}
async function publishVideo(filePath,{title,privacyLevel,disableComment=false,disableDuet=false,disableStitch=false,isAigc=false,rendersDir=path.join(__dirname,'renders')}={},fetchImpl=fetch){
 const video=inspectVideo(filePath,rendersDir),caption=String(title||'').trim().slice(0,2200);
 if(!caption)throw new Error('Enter and review a TikTok caption before publishing.');
 const creator=await creatorInfo(fetchImpl);
 if(creator.maxDuration&&video.duration>creator.maxDuration)throw new Error('This creator account allows a maximum of '+creator.maxDuration+' seconds per post.');
 if(!creator.privacyLevels.includes(privacyLevel))throw new Error('Select a privacy level returned by TikTok creator info.');
 const {chunkSize,totalChunks}=uploadPlan(video.size);
 const init=await apiPost('/v2/post/publish/video/init/',{post_info:{title:caption,privacy_level:privacyLevel,disable_comment:!!disableComment||creator.commentDisabled,disable_duet:!!disableDuet||creator.duetDisabled,disable_stitch:!!disableStitch||creator.stitchDisabled,is_aigc:!!isAigc},source_info:{source:'FILE_UPLOAD',video_size:video.size,chunk_size:chunkSize,total_chunk_count:totalChunks}},fetchImpl);
 const uploadUrl=String(init.data?.upload_url||'');let parsed;try{parsed=new URL(uploadUrl)}catch{throw new Error('TikTok did not return a valid upload URL.')}
 if(parsed.protocol!=='https:'||parsed.hostname!=='open-upload.tiktokapis.com')throw new Error('TikTok returned an unexpected upload host; upload was stopped.');
 const fd=fs.openSync(video.file,'r');
 try{for(let i=0;i<totalChunks;i++){
  const start=i*chunkSize,end=i===totalChunks-1?video.size-1:start+chunkSize-1,length=end-start+1,buffer=Buffer.alloc(length);
  const read=fs.readSync(fd,buffer,0,length,start);if(read!==length)throw new Error('Could not read the full video upload chunk.');
  const put=await fetchImpl(uploadUrl,{method:'PUT',headers:{'Content-Type':'video/mp4','Content-Length':String(length),'Content-Range':'bytes '+start+'-'+end+'/'+video.size},body:buffer,signal:AbortSignal.timeout(120000)});
  if(!put.ok)throw new Error('TikTok video upload failed on chunk '+(i+1)+' of '+totalChunks+' (HTTP '+put.status+').');
 }}finally{fs.closeSync(fd)}
 return {ok:true,publishId:init.data.publish_id||'',chunksUploaded:totalChunks,videoSize:video.size,duration:video.duration,privacyLevel,status:'UPLOADED_TO_TIKTOK_FOR_PROCESSING',note:'TikTok is processing the video. Use Check posting status to confirm the final result.'};
}
async function publishStatus(publishId,fetchImpl=fetch){
 const id=String(publishId||'').trim();if(!id||id.length>200)throw new Error('A valid TikTok publish ID is required.');
 const result=await apiPost('/v2/post/publish/status/fetch/',{publish_id:id},fetchImpl);
 return result.data||result;
}
function disconnect(){const file=tokenPath();try{fs.rmSync(file,{force:true})}catch{}return {connected:false};}
module.exports={status,beginAuthorization,completeAuthorization,creatorInfo,publishVideo,publishStatus,disconnect,tokenPath,inspectVideo,uploadPlan,createCodeChallenge};

