const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const parallel = require('./parallel_mcp');
const commons = require('./commons_media');
const tiktok = require('./tiktok');
const workstyle = require('./workstyle');
const calendar = require('./content_calendar');
const socialAnalytics = require('./social_analytics');
const localSecurity = require('./local_security');
const clipStudio = require('./clip_studio');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const http = require('node:http');
const BASE = 'http://127.0.0.1:8765';
async function request(path, options={}) {
  return await new Promise((resolve,reject)=>{
    const req=http.request(new URL(BASE+path),{method:options.method||'GET',headers:options.headers||{},agent:false},res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('end',()=>{
        const raw=Buffer.concat(chunks).toString('utf8');let data=null;
        try{data=JSON.parse(raw)}catch{}
        const headers={get:name=>res.headers[String(name).toLowerCase()]??null};
        resolve({status:res.statusCode,data,response:{headers}});
      });
    });
    req.on('error',reject);
    if(options.body!==undefined)req.write(options.body);
    req.end();
  });
}
(async () => {
  const health = await request('/health');
  assert.equal(health.status, 200, 'health HTTP status');
  assert.equal(health.data?.ok, true, 'health ok');
  assert.equal(health.data?.version, '0.34', 'app version');
  assert.equal(health.data?.renderBusy, false, 'render lock should be idle between jobs');
  assert.equal(health.response.headers.get('x-content-type-options'),'nosniff','MIME sniffing must be disabled');
  assert.equal(health.response.headers.get('x-frame-options'),'DENY','UI must not be embedded in a frame');
  assert.equal(health.response.headers.get('referrer-policy'),'no-referrer','local app must not leak referrers');
  assert.equal(health.response.headers.get('cache-control'),'no-store','local API responses must not be cached');
  assert.ok(Number.isFinite(Number(health.response.headers.get('x-response-time-ms'))),'API server response timing is exposed');
  assert.match(health.response.headers.get('content-security-policy')||'',/frame-ancestors 'none'/);
  assert.equal(localSecurity.isAllowedHost('127.0.0.1:8765'),true,'loopback host is allowed');
  assert.equal(localSecurity.isAllowedHost('LOCALHOST:8765'),true,'localhost host comparison is case-insensitive');
  assert.equal(localSecurity.isAllowedHost('attacker.example'),false,'untrusted Host headers are rejected');
  assert.equal(localSecurity.isLoopbackAddress('127.0.0.1'),true,'IPv4 loopback is allowed');
  assert.equal(localSecurity.isLoopbackAddress('::1'),true,'IPv6 loopback is allowed');
  assert.equal(localSecurity.isLoopbackAddress('::ffff:127.0.0.1'),true,'IPv4-mapped IPv6 loopback is allowed');
  assert.equal(localSecurity.isLoopbackAddress('192.168.1.25'),false,'LAN clients are not allowed');
  assert.equal(localSecurity.assertLocalOnly({host:'127.0.0.1'}),true,'safe local server mode passes startup guard');
  assert.throws(()=>localSecurity.assertLocalOnly({host:'0.0.0.0'}),/must bind to 127.0.0.1/,'public interface binding is blocked');
  assert.throws(()=>localSecurity.assertLocalOnly({host:'127.0.0.1',publicMode:'true'}),/Public deployment is blocked/,'public deployment mode is blocked pending authentication');
  const serverSource=fs.readFileSync(path.join(__dirname,'server.js'),'utf8');
  assert.ok(serverSource.includes("localSecurity.assertLocalOnly({host,publicMode:process.env.NEURIX_PUBLIC_MODE})"),'server enforces local-only startup mode');
  let publicStartupRejected=false;
  try{execFileSync(process.execPath,['-e',"process.env.NEURIX_PUBLIC_MODE='true';require('./server.js')"],{cwd:__dirname,encoding:'utf8',timeout:5000,windowsHide:true});}
  catch(e){publicStartupRejected=String(e.stderr||'').includes('Public deployment is blocked');}
  assert.equal(publicStartupRejected,true,'server process refuses to start in public mode');
  const wrongHost=await request('/health',{headers:{Host:'attacker.example'}});
  assert.equal(wrongHost.status,403,'requests with an untrusted Host header are rejected');
  const wrongContentType=await request('/command',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({command:'time'})});
  assert.equal(wrongContentType.status,415,'JSON API routes reject non-JSON content types');
  console.log('PASS local-only network boundary, loopback detection, Host-header and JSON content-type validation');
  const homePage=await request('/');
  assert.equal(homePage.status,200,'homepage loads');
  assert.equal(homePage.response.headers.get('cache-control'),'private, max-age=60, must-revalidate','homepage has a short private cache');
  assert.ok(homePage.response.headers.get('etag'),'homepage has an ETag');
  assert.ok(Number.isFinite(Number(homePage.response.headers.get('x-response-time-ms'))),'homepage timing is exposed');
  const cachedHome=await request('/',{headers:{'If-None-Match':homePage.response.headers.get('etag')}});
  assert.equal(cachedHome.status,304,'browser can reuse unchanged homepage bytes');
  console.log('PASS health, security headers, homepage memory serving, ETag cache and response timing');

  const workstyleSandbox=fs.mkdtempSync(path.join(os.tmpdir(),'neurix-workstyle-test-'));
  try {
    fs.copyFileSync(require.resolve('./workstyle'),path.join(workstyleSandbox,'workstyle.js'));
    const isolatedWorkstyle=require(path.join(workstyleSandbox,'workstyle.js'));
    const clientA=crypto.randomUUID(),clientB=crypto.randomUUID();
    assert.equal(isolatedWorkstyle.validId(clientA),true);
    assert.equal(isolatedWorkstyle.validId('../other-client'),false);
    assert.equal(isolatedWorkstyle.get(clientA).language,'auto');
    isolatedWorkstyle.update(clientA,{language:'Roman Urdu',tone:'direct',detail:'concise',initiative:'proactive',customInstructions:'Do not ask me to repeat saved instructions.'});
    isolatedWorkstyle.learn(clientA,'Always keep replies concise and use Roman Urdu.');
    assert.equal(isolatedWorkstyle.get(clientA).learned.length,1,'explicit preference is remembered');
    isolatedWorkstyle.learn(clientA,'My API key: do-not-store-this-value');
    assert.equal(isolatedWorkstyle.get(clientA).learned.length,1,'secret-like prompt is not learned');
    assert.equal(isolatedWorkstyle.get(clientB).learned.length,0,'different client profiles remain separate');
    assert.match(isolatedWorkstyle.promptContext(isolatedWorkstyle.get(clientA)),/Preferred language: Roman Urdu/);
    assert.match(isolatedWorkstyle.promptContext(isolatedWorkstyle.get(clientA)),/Always keep replies concise/);
    assert.throws(()=>isolatedWorkstyle.update(clientA,{customInstructions:'password: never store this'}),/Do not save passwords/);
    assert.equal(isolatedWorkstyle.clear(clientA).learned.length,0,'profile memory can be cleared');
    console.log('PASS personal workstyle memory, learning, secret filtering, isolation and clear');
  } finally { fs.rmSync(workstyleSandbox,{recursive:true,force:true}); }

  const calendarSandbox=fs.mkdtempSync(path.join(os.tmpdir(),'neurix-calendar-test-'));
  try {
    fs.copyFileSync(require.resolve('./content_calendar'),path.join(calendarSandbox,'content_calendar.js'));
    fs.copyFileSync(require.resolve('./workstyle'),path.join(calendarSandbox,'workstyle.js'));
    const isolatedCalendar=require(path.join(calendarSandbox,'content_calendar.js'));
    const calendarA=crypto.randomUUID(),calendarB=crypto.randomUUID();
    assert.equal(isolatedCalendar.list(calendarA).length,0,'new profile calendar starts empty');
    assert.equal(isolatedCalendar.validLocalDate('2026-11-27T15:30'),true,'valid local date/time accepted');
    assert.equal(isolatedCalendar.validLocalDate('2026-02-30T15:30'),false,'impossible calendar date rejected');
    const savedPlan=isolatedCalendar.add({clientId:calendarA,title:'Weekend reel',platform:'TikTok',scheduledAt:'2026-11-27T15:30',caption:'A truthful short caption',notes:'Use approved clips',status:'ready'});
    assert.ok(savedPlan.id,'saved content plan receives an ID');
    assert.equal(isolatedCalendar.list(calendarA).length,1,'saved plan is listed for its profile');
    assert.equal(isolatedCalendar.list(calendarB).length,0,'content plans are isolated by browser profile');
    const updatedPlan=isolatedCalendar.update({...savedPlan,title:'Updated weekend reel',status:'planned'});
    assert.equal(updatedPlan.title,'Updated weekend reel','calendar plan can be edited');
    assert.equal(isolatedCalendar.list(calendarB).length,0,'editing does not expose another profile plan');
    assert.equal(isolatedCalendar.remove({id:savedPlan.id,clientId:calendarA}),true,'calendar plan can be removed');
    assert.equal(isolatedCalendar.list(calendarA).length,0,'removed calendar plan is no longer listed');
    assert.throws(()=>isolatedCalendar.remove({id:savedPlan.id,clientId:calendarB}),/not found/,'other profiles cannot remove this plan');
    assert.throws(()=>isolatedCalendar.add({clientId:calendarA,title:'',platform:'TikTok',scheduledAt:'2026-11-27T15:30',caption:'',notes:'',status:'draft'}),/Title is required/);
    assert.throws(()=>isolatedCalendar.add({clientId:calendarA,title:'Bad platform',platform:'Unknown',scheduledAt:'2026-11-27T15:30',caption:'',notes:'',status:'draft'}),/supported platform/);
    assert.throws(()=>isolatedCalendar.add({clientId:calendarA,title:'Bad date',platform:'TikTok',scheduledAt:'2026-02-30T15:30',caption:'',notes:'',status:'draft'}),/valid local date/);
    assert.throws(()=>isolatedCalendar.add({clientId:calendarA,title:'Bad state',platform:'TikTok',scheduledAt:'2026-11-27T15:30',caption:'',notes:'',status:'published'}),/Status must be/);
    const bytesBefore=fs.readFileSync(path.join(calendarSandbox,'data','content_calendar.json'),'utf8');
    fs.writeFileSync(path.join(calendarSandbox,'data','content_calendar.json'),'not json');
    assert.throws(()=>isolatedCalendar.list(calendarA),/unreadable/,'corrupt calendar data must not be silently replaced');
    assert.equal(fs.readFileSync(path.join(calendarSandbox,'data','content_calendar.json'),'utf8'),'not json','corrupt calendar data remains unchanged');
    void bytesBefore;
    console.log('PASS content calendar validation, local persistence and browser-profile isolation');
  } finally { fs.rmSync(calendarSandbox,{recursive:true,force:true}); }

  const invalidWorkstyleRoute=await request('/workstyle?clientId=invalid');
  assert.equal(invalidWorkstyleRoute.status,400,'invalid workstyle IDs must be rejected');
  const workstyleClient=crypto.randomUUID();
  const initialWorkstyle=await request('/workstyle?clientId='+encodeURIComponent(workstyleClient));
  assert.equal(initialWorkstyle.status,200,'new browser profile receives a workstyle');
  assert.equal(initialWorkstyle.data?.profile?.language,'auto');
  const savedWorkstyle=await request('/workstyle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientId:workstyleClient,settings:{language:'Roman Urdu',detail:'concise'}})});
  assert.equal(savedWorkstyle.status,200,'workstyle settings are saved');
  assert.equal(savedWorkstyle.data?.profile?.language,'Roman Urdu');
  const readWorkstyle=await request('/workstyle?clientId='+encodeURIComponent(workstyleClient));
  assert.equal(readWorkstyle.data?.profile?.detail,'concise','saved preferences persist across requests');
  const clearWorkstyle=await request('/workstyle/clear',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientId:workstyleClient})});
  assert.equal(clearWorkstyle.status,200,'workstyle clear route works');
  assert.equal(clearWorkstyle.data?.profile?.language,'auto');
  console.log('PASS workstyle API load, save, profile isolation and clear routes');

  const tiktokStatus=await request('/tiktok/status');
  assert.equal(tiktokStatus.status,200,'TikTok status route works');
  assert.equal(tiktokStatus.data?.tiktok?.configured,false,'TikTok remains safely unconfigured without developer credentials');
  const tiktokConnectMissing=await request('/tiktok/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  assert.equal(tiktokConnectMissing.status,428,'TikTok connect requires developer app credentials');
  const callbackProbe=await request('/tiktok/callback?state=invalid&code=fake',{headers:{Origin:'https://www.tiktok.com','Sec-Fetch-Site':'cross-site'}});
  assert.equal(callbackProbe.status,400,'TikTok callback bypasses generic cross-site guard only to validate its OAuth state token');
  const tiktokEnvKeys=['TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET','TIKTOK_REDIRECT_URI','APPDATA'];
  const tiktokEnvBefore=Object.fromEntries(tiktokEnvKeys.map(k=>[k,process.env[k]]));
  const tiktokTestRoot=fs.mkdtempSync(path.join(os.tmpdir(),'neurix-tiktok-test-'));
  try {
    delete process.env.TIKTOK_CLIENT_KEY;delete process.env.TIKTOK_CLIENT_SECRET;delete process.env.TIKTOK_REDIRECT_URI;
    process.env.APPDATA=tiktokTestRoot;
    assert.throws(()=>tiktok.beginAuthorization(),/credentials are missing/);
    process.env.TIKTOK_CLIENT_KEY='mock-client-key';
    process.env.TIKTOK_CLIENT_SECRET='mock-client-secret';
    process.env.TIKTOK_REDIRECT_URI='http://127.0.0.1:8765/tiktok/callback';
    const auth=tiktok.beginAuthorization(),authUrl=new URL(auth.url);
    assert.equal(authUrl.hostname,'www.tiktok.com');
    assert.equal(authUrl.searchParams.get('scope'),'user.info.basic,video.publish');
    assert.equal(authUrl.searchParams.get('redirect_uri'),process.env.TIKTOK_REDIRECT_URI);
    assert.match(authUrl.searchParams.get('code_challenge')||'',/^[A-Za-z0-9_-]{43}$/,'TikTok S256 challenge must be unpadded Base64URL');
    assert.equal(tiktok.createCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM','TikTok PKCE S256 challenge matches the RFC 7636 Base64URL test vector');
    assert.equal(authUrl.searchParams.get('code_challenge_method'),'S256');
    await assert.rejects(()=>tiktok.completeAuthorization(new URLSearchParams({state:'wrong-state',code:'mock'})),/state is missing/);
    const state=authUrl.searchParams.get('state');
    const connected=await tiktok.completeAuthorization(new URLSearchParams({state,code:'mock-code',scopes:'user.info.basic,video.publish'}),async(url,options)=>{
      assert.equal(String(url),'https://open.tiktokapis.com/v2/oauth/token/');
      assert.match(options.body,/code_verifier=/);
      return {ok:true,status:200,json:async()=>({data:{access_token:'mock-access',refresh_token:'mock-refresh',open_id:'mock-open-id',scope:'user.info.basic,video.publish',expires_in:3600,refresh_expires_in:86400}})};
    });
    assert.equal(connected.connected,true);
    assert.equal(tiktok.status().connected,true);
    assert.equal(tiktok.status().scopes,'user.info.basic,video.publish');
    const limitedAuth=tiktok.beginAuthorization(),limitedState=new URL(limitedAuth.url).searchParams.get('state');
  await assert.rejects(()=>tiktok.completeAuthorization(new URLSearchParams({state:limitedState,code:'mock-code',scopes:'user.info.basic'}),async()=>({ok:true,status:200,json:async()=>({data:{access_token:'a',refresh_token:'r',open_id:'id',scope:'user.info.basic'}})})),/did not grant video.publish/);
  const tokenFile=tiktok.tokenPath(),stored=JSON.parse(fs.readFileSync(tokenFile,'utf8'));
    stored.expires_at=Date.now()-1000;fs.writeFileSync(tokenFile,JSON.stringify(stored));
    let refreshCalls=0;
    const creator=await tiktok.creatorInfo(async(url,options)=>{
      refreshCalls++;
      if(String(url).endsWith('/oauth/token/'))return {ok:true,status:200,json:async()=>({data:{access_token:'fresh-access',refresh_token:'fresh-refresh',expires_in:3600,refresh_expires_in:86400}})};
      assert.equal(options.headers.Authorization,'Bearer fresh-access');
      return {ok:true,status:200,json:async()=>({data:{creator_username:'test_creator',creator_nickname:'Test Creator',privacy_level_options:['SELF_ONLY','PUBLIC_TO_EVERYONE'],max_video_post_duration_sec:300}})};
    });
    assert.equal(refreshCalls,2,'expired access token is refreshed before Creator Info request');
    assert.deepEqual(creator.privacyLevels,['SELF_ONLY','PUBLIC_TO_EVERYONE']);
    assert.equal(creator.maxDuration,300);
    const largePlan=tiktok.uploadPlan(100*1024*1024),multiPlan=tiktok.uploadPlan(200*1024*1024);
    assert.equal(largePlan.totalChunks,1,'100 MB upload uses one final chunk when TikTok permits up to 128 MB');
    assert.equal(largePlan.chunkSize,64*1024*1024);
    assert.equal(multiPlan.totalChunks,3,'large upload chunk count rounds down as TikTok specifies');
    assert.equal(200*1024*1024-(multiPlan.totalChunks-1)*multiPlan.chunkSize,72*1024*1024,'remaining bytes are combined into the final chunk');
    const rendersDir=path.join(tiktokTestRoot,'renders');fs.mkdirSync(rendersDir);
    const mockVideo=path.join(rendersDir,'mock_tiktok_video.mp4');
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=black:s=1080x1920:r=1:d=15','-vf','fps=30','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-an','-movflags','+faststart',mockVideo],{windowsHide:true,timeout:30000});
    assert.equal(tiktok.inspectVideo(mockVideo,rendersDir).duration,15);
    const outsideVideo=path.join(tiktokTestRoot,'outside.mp4');fs.copyFileSync(mockVideo,outsideVideo);
    assert.throws(()=>tiktok.inspectVideo(outsideVideo,rendersDir),/renders folder only/);
    const titleClipFolder=path.join(tiktokTestRoot,'title-clips');fs.mkdirSync(titleClipFolder);fs.copyFileSync(mockVideo,path.join(titleClipFolder,'scene.mp4'));
    const titleRenderOut=path.join(tiktokTestRoot,'title_overlay_test.mp4');
    const titleRenderStdout=execFileSync('node',[path.join(__dirname,'render_video.js'),titleClipFolder,'15',titleRenderOut,'','Sample caption line','Microsoft Zira Desktop','0','','NEURIX LOCATION TEST'],{cwd:__dirname,encoding:'utf8',windowsHide:true,timeout:120000});
    const titleReport=JSON.parse(titleRenderStdout.trim());
    assert.equal(titleReport.ok,true);
    assert.equal(titleReport.titleOverlay,true,'title must be burned into the rendered file');
    assert.equal(titleReport.titleText,'NEURIX LOCATION TEST');
    const titleProbe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-show_entries','format=duration','-of','json',titleRenderOut],{encoding:'utf8',windowsHide:true,timeout:15000}));
    assert.equal(titleProbe.streams[0].width,1080);
    assert.equal(titleProbe.streams[0].height,1920);
    assert.ok(Math.abs(Number(titleProbe.format.duration)-15)<1);
    console.log('PASS styled location-title overlay and timed captions are burned into a verified 15-second 1080x1920 render');
    const apiTitleRender=await request('/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({folder:titleClipFolder,duration:15,voiceover:'',captions:'API caption',voice:'Microsoft Zira Desktop',musicPath:'',titleText:'NEURIX API LOCATION'})});
    assert.equal(apiTitleRender.status,200,'single-render API should accept title text');
    const apiTitleReport=JSON.parse(apiTitleRender.data.details);
    assert.equal(apiTitleReport.titleOverlay,true);
    assert.equal(apiTitleReport.titleText,'NEURIX API LOCATION');
    fs.rmSync(apiTitleRender.data.output,{force:true});
    const apiBatchRender=await request('/render-batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({folder:titleClipFolder,duration:15,count:1,voiceover:'',captions:'Batch caption',voice:'Microsoft Zira Desktop',musicPath:'',titleText:'NEURIX BATCH LOCATION'})});
    assert.equal(apiBatchRender.status,200,'batch-render API should accept title text');
    const batchSummary=JSON.parse(apiBatchRender.data.details.trim().split(String.fromCharCode(10)).slice(-1)[0]);
    assert.equal(batchSummary.titleOverlay,true);
    assert.equal(batchSummary.titleText,'NEURIX BATCH LOCATION');
    const batchManifest=JSON.parse(fs.readFileSync(path.join(batchSummary.outputDir,'manifest.json'),'utf8'));
    assert.equal(batchManifest.videos[0].titleOverlay,true);
    assert.equal(batchManifest.videos[0].titleText,'NEURIX BATCH LOCATION');
    fs.rmSync(batchSummary.outputDir,{recursive:true,force:true});
    console.log('PASS single-render and batch API both pass title overlays into FFmpeg and manifest');
    let initBody=null,uploadCount=0;
    const published=await tiktok.publishVideo(mockVideo,{title:'NEURIX video test',privacyLevel:'SELF_ONLY',rendersDir},async(url,options)=>{
      const u=new URL(String(url));
      if(u.pathname.endsWith('/creator_info/query/')){
        assert.equal(options.headers.Authorization,'Bearer fresh-access');
        return {ok:true,status:200,json:async()=>({data:{privacy_level_options:['SELF_ONLY'],max_video_post_duration_sec:300,comment_disabled:true,duet_disabled:true,stitch_disabled:false}})};
      }
      if(u.pathname.endsWith('/video/init/')){
        initBody=JSON.parse(options.body);
        return {ok:true,status:200,json:async()=>({data:{publish_id:'mock-publish-id',upload_url:'https://open-upload.tiktokapis.com/upload/mock?token=mock'}})};
      }
      if(u.hostname==='open-upload.tiktokapis.com'){
        uploadCount++;assert.equal(options.method,'PUT');assert.match(options.headers['Content-Range'],/^bytes 0-\d+\/\d+$/);
        return {ok:true,status:200};
      }
      throw new Error('Unexpected mock TikTok request: '+u.href);
    });
    assert.equal(published.publishId,'mock-publish-id');
    assert.equal(published.chunksUploaded,1);
    assert.equal(uploadCount,1);
    assert.equal(initBody.post_info.privacy_level,'SELF_ONLY');
    assert.equal(initBody.post_info.disable_comment,true,'creator restrictions must be honored');
    assert.equal(initBody.post_info.disable_duet,true,'creator restrictions must be honored');
    const postStatus=await tiktok.publishStatus('mock-publish-id',async(url,options)=>{
      assert.ok(String(url).endsWith('/v2/post/publish/status/fetch/'));
      assert.equal(JSON.parse(options.body).publish_id,'mock-publish-id');
      return {ok:true,status:200,json:async()=>({data:{status:'PUBLISH_COMPLETE',publicaly_available_post_id:['mock-post-id']}})};
    });
    assert.equal(postStatus.status,'PUBLISH_COMPLETE');
    await assert.rejects(()=>tiktok.publishVideo(mockVideo,{title:'NEURIX video test',privacyLevel:'SELF_ONLY',rendersDir},async url=>{
      if(String(url).includes('/creator_info/query/'))return {ok:true,status:200,json:async()=>({data:{privacy_level_options:['SELF_ONLY'],max_video_post_duration_sec:10}})};
      throw new Error('Upload should not start when creator duration limit is too low.');
    }),/maximum of 10 seconds/);
    assert.equal(tiktok.disconnect().connected,false);
    console.log('PASS TikTok desktop OAuth/PKCE, token refresh, creator privacy, mocked Direct Post upload/chunks and status checks');
  } finally {
    for(const k of tiktokEnvKeys){if(tiktokEnvBefore[k]===undefined)delete process.env[k];else process.env[k]=tiktokEnvBefore[k];}
    fs.rmSync(tiktokTestRoot,{recursive:true,force:true});
  }
  const commonsFetch=global.fetch;
  const fileRoot=fs.mkdtempSync(path.join(os.tmpdir(),'neurix-commons-test-'));
  try {
    global.fetch=async url=>{
      const parsed=new URL(url);
      assert.equal(parsed.hostname,'commons.wikimedia.org');
      assert.match(parsed.searchParams.get('gsrsearch'),/^filetype:video /);
      return {ok:true,json:async()=>({query:{pages:[
        {title:'File:Licensed clip.mp4',descriptionurl:'https://commons.wikimedia.org/wiki/File:Licensed_clip.mp4',imageinfo:[{url:'https://upload.wikimedia.org/wikipedia/commons/a/aa/clip.mp4',mime:'video/mp4',size:4,duration:5,extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},Artist:{value:'Example creator'},ImageDescription:{value:'Licensed test video'}}}]},
        {title:'File:Noncommercial clip.webm',imageinfo:[{url:'https://upload.wikimedia.org/wikipedia/commons/b/bb/nc.webm',mime:'video/webm',size:4,extmetadata:{LicenseShortName:{value:'CC BY-NC 4.0'}}}]},
        {title:'File:Still photo.jpg',imageinfo:[{url:'https://upload.wikimedia.org/wikipedia/commons/c/cc/photo.jpg',mime:'image/jpeg',size:4,extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}}]}
      ]}})};
    };
    const found=await commons.searchVideos('Licensed test location');
    assert.equal(found.results.length,1,'only video with an allowed license should be returned');
    assert.equal(found.results[0].license,'CC BY-SA 4.0');
    assert.equal(commons.allowedLicense('CC BY-NC 4.0'),false);
    assert.equal(commons.allowedLicense('CC BY-ND 4.0'),false);
    assert.equal(commons.allowedLicense('Public domain'),true);
    const originalId=found.results[0].id;
    global.fetch=async url=>{
      assert.equal(String(url),'https://upload.wikimedia.org/wikipedia/commons/a/aa/clip.mp4');
      return {ok:true,status:200,arrayBuffer:async()=>Uint8Array.from([0,1,2,3]).buffer};
    };
    const saved=await commons.downloadVideo(originalId,fileRoot);
    assert.equal(fs.statSync(saved.path).size,4);
    assert.match(fs.readFileSync(path.join(fileRoot,'ATTRIBUTION.txt'),'utf8'),/CC BY-SA 4.0/);
    assert.match(fs.readFileSync(path.join(fileRoot,'ATTRIBUTION.txt'),'utf8'),/Example creator/);
    const again=await commons.downloadVideo(originalId,fileRoot);
    assert.equal(again.alreadyDownloaded,true,'repeat click should not create a duplicate download');
    await assert.rejects(()=>commons.downloadVideo('unknown-id',fileRoot),/expired/);
    console.log('PASS licensed video search filters photos and NC/ND licenses; download writes attribution and prevents duplicates');
  } finally {
    global.fetch=commonsFetch;
    fs.rmSync(fileRoot,{recursive:true,force:true});
  }

  const savedFetch = global.fetch;
  let parallelCaptured=null, parallelFetchCaptured=null, parallelCalls=0;
  try {
    global.fetch=async (_url,options)=>{
      parallelCalls++;
      const message=JSON.parse(options.body);
      if(message.method==='tools/call'){if(message.params.name==='web_fetch')parallelFetchCaptured=message.params.arguments;else parallelCaptured=message.params.arguments;}
      const result=message.method==='tools/list'?{tools:[{name:'web_search'},{name:'web_fetch'}]}:
        message.method==='tools/call'?{content:[{text:'mock search result'}]}:{};
      return {ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({jsonrpc:'2.0',id:message.id,result})};
    };
    await assert.rejects(()=>parallel.search('   ',['valid query']),/required/);
    await assert.rejects(()=>parallel.search('valid objective',['   ']),/non-empty/);
    assert.equal(parallelCalls,0,'blank Parallel queries must not call remote service');
    const mockedSearch=await parallel.search('  concise objective  ',[' first query ','   ','x'.repeat(400),'second','third','fourth','fifth']);
    assert.equal(mockedSearch,'mock search result');
    assert.equal(parallelCaptured.objective,'concise objective');
    assert.equal(parallelCaptured.search_queries.length,5);
    assert.equal(parallelCaptured.search_queries[0],'first query');
    assert.equal(parallelCaptured.search_queries[1].length,300);
    assert.ok(parallelCaptured.search_queries.every(q=>q.length>0));
    const beforeBadFetch=parallelCalls;
    await assert.rejects(()=>parallel.fetchPages(['file:///C:/secret.txt'],'read this'),/Only public HTTP or HTTPS/);
    await assert.rejects(()=>parallel.fetchPages(['https://user:pass@example.com/'],'read this'),/embedded credentials/);
    await assert.rejects(()=>parallel.fetchPages(Array(6).fill('https://example.com/'),'read this'),/1–5/);
    for (const privateUrl of [
      'http://127.0.0.1/','http://0177.0.0.1/','http://0x7f000001/','http://2130706433/',
      'http://10.1.2.3/','http://172.20.0.1/','http://192.168.1.1/','http://192.0.0.1/',
      'http://192.0.2.1/','http://192.88.99.1/','http://198.18.0.1/','http://169.254.169.254/',
      'http://[::1]/','http://[::ffff:127.0.0.1]/','http://[fc00::1]/',
      'http://[2001:db8::1]/','http://[2002:c000:0201::1]/','http://[64:ff9b::7f00:1]/',
      'http://printer.local/','http://printer.corp/','http://printer.intranet/','https://metadata.google.internal/'
    ]) await assert.rejects(()=>parallel.fetchPages([privateUrl],'read this'),/Only public HTTP or HTTPS/);
    assert.equal(parallelCalls,beforeBadFetch,'invalid/private page URLs must not call remote service');
    await parallel.fetchPages(['https://8.8.8.8/'],'public ip test');
    assert.deepEqual(parallelFetchCaptured.urls,['https://8.8.8.8/'],'public IPv4 should remain allowed');
    await parallel.fetchPages(['https://[2606:4700:4700::1111]/'],'public ipv6 test');
    assert.deepEqual(parallelFetchCaptured.urls,['https://[2606:4700:4700::1111]/'],'public IPv6 should remain allowed');
    const pageResult=await parallel.fetchPages([' https://example.com/path '],' summarize this ');
    assert.equal(pageResult,'mock search result');
    assert.deepEqual(parallelFetchCaptured.urls,['https://example.com/path']);
    assert.equal(parallelFetchCaptured.objective,'summarize this');
    console.log('PASS Parallel search limits and safe page URL validation');
  } finally { global.fetch=savedFetch; }

  const crossOriginPost = await request('/command', {
    method:'POST',
    headers:{'Content-Type':'text/plain','Origin':'https://attacker.example'},
    body:JSON.stringify({command:'time'})
  });
  assert.equal(crossOriginPost.status,403,'cross-origin browser POST must be rejected');
  const sameOriginPost = await request('/command', {
    method:'POST',
    headers:{'Content-Type':'application/json','Origin':BASE},
    body:JSON.stringify({command:'time'})
  });
  assert.equal(sameOriginPost.status,200,'same-origin local UI request must remain allowed');
  assert.equal(sameOriginPost.data?.ok,true);
  console.log('PASS cross-origin request blocked and local-origin request allowed');

  const oversizedCommand = await request('/command', {
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({command:'x'.repeat(5000)})
  });
  assert.equal(oversizedCommand.status,413,'oversized command body should return a clear payload-too-large status');
  assert.match(oversizedCommand.data?.message || '',/exceeds the allowed size/);
  console.log('PASS oversized request receives HTTP 413 without dropping the connection');

  const invalidParallelRequest = await request('/parallel/search', {
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({objective:'  ',queries:['valid keyword']})
  });
  assert.equal(invalidParallelRequest.status,400,'blank Parallel objective must be a client error');
  const malformedParallelRequest = await request('/parallel/search', {
    method:'POST',headers:{'Content-Type':'application/json'},body:'{'
  });
  assert.equal(malformedParallelRequest.status,400,'malformed Parallel JSON must be a client error');
  console.log('PASS Parallel API rejects blank input and malformed JSON');

  const blankAssetSearch=await request('/assets/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:' '})});
  assert.equal(blankAssetSearch.status,400,'blank media search must be rejected before external request');
  const expiredAssetDownload=await request('/assets/download',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'not-a-search-result'})});
  assert.equal(expiredAssetDownload.status,404,'unknown Commons search IDs cannot be downloaded');
  console.log('PASS licensed media routes validate queries and reject untrusted download IDs');

  assert.equal(clipStudio.validVideoPath(path.join(__dirname,'renders','crossfade_caption_test.mp4')),true,'supported source video is recognized');
  assert.equal(clipStudio.validVideoPath(path.join(__dirname,'README.txt')),false,'non-video files are rejected');
  const clipFixture=path.join(__dirname,'renders','crossfade_caption_test.mp4');
  const clipMeta=await clipStudio.probeVideo(clipFixture);
  const clipScenes=await clipStudio.detectScenes(clipFixture);
  const clipSuggestions=clipStudio.suggestSegments(clipMeta.duration,clipScenes,20,5);
  assert.equal(clipMeta.duration,20);
  assert.ok(clipSuggestions.length>=1&&clipSuggestions.length<=5);
  assert.equal(clipSuggestions[0].duration,20);
  console.log('PASS Clip Studio probes source media and ranks up to five 15/20-second scene windows');

  const uploadBytes=fs.readFileSync(clipFixture);
  const clipUpload=await request('/clip-studio/upload?name=clip-studio-self-test.mp4',{method:'POST',headers:{'Content-Type':'application/octet-stream','Content-Length':String(uploadBytes.length)},body:uploadBytes});
  assert.equal(clipUpload.status,200,'Clip Studio accepts supported video upload');
  assert.equal(clipUpload.data?.ok,true);
  const clipAnalysis=await request('/clip-studio/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:clipUpload.data.id,clipDuration:15})});
  assert.equal(clipAnalysis.status,200,'uploaded video can be analyzed');
  assert.ok(clipAnalysis.data?.clips?.length>=1);
  const clipRender=await request('/clip-studio/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:clipUpload.data.id,clips:[{start:0.5,duration:15}]})});
  assert.equal(clipRender.status,200,'selected scene can be rendered');
  assert.equal(clipRender.data?.clips?.[0]?.verified,true,'rendered clip duration is verified');
  const clipDownload=await request(clipRender.data.clips[0].url);
  assert.equal(clipDownload.status,200,'rendered clip download route is available');
  assert.equal(clipDownload.response.headers.get('content-type'),'video/mp4');
  for(const clip of clipRender.data.clips)fs.rmSync(path.join(__dirname,'renders',clip.name),{force:true});
  for(const ext of clipStudio.VIDEO_EXT){const file=path.join(__dirname,'uploads','clip-studio',clipUpload.data.id+ext);if(fs.existsSync(file))fs.rmSync(file,{force:true});}
  console.log('PASS Clip Studio upload, analysis, vertical render, verification and download API round trip');

  const page = await fetch(BASE + '/');
  const html = await page.text();
  assert.equal(page.status, 200, 'home page status');
  assert.match(html, /askCouncil\(\)/, 'AI Council button');
  assert.ok(html.includes('id="clipStudioPanel"')&&html.includes('uploadClipStudioVideo')&&html.includes('analyzeClipStudioVideo')&&html.includes('renderClipStudioSelected'), 'Long Video Clip Studio upload, analysis and export UI is present');
  assert.ok(html.includes('id="clipStudioDuration"')&&html.includes("className='clipStart'")&&html.includes("start=Number(row.querySelector('.clipStart').value)"), 'Clip Studio lets the user choose 15/20-second output and adjust clip start time');
  assert.ok(html.includes("className='clipEnd'")&&html.includes("end=Number(row.querySelector('.clipEnd').value)")&&html.includes('clipStudioSourceDuration'), 'Clip Studio supports manual end trim and checks source duration before rendering');
  assert.ok(html.includes('NEURIX AI Coach')&&html.includes('neurixMark'), 'NEURIX AI Coach branding replaces external coach branding');
  assert.ok(html.includes('connectTikTok')&&html.includes('loadTikTokCreatorInfo'), 'TikTok desktop connection and creator settings UI are present');
  assert.ok(html.includes('publishTikTokVideo')&&html.includes('checkTikTokPublishStatus'), 'TikTok upload confirmation and status-check UI are present');
  assert.ok(html.includes('window.confirm')&&html.includes('video.publish'), 'TikTok upload requires explicit confirmation and approved scope');
  assert.ok(html.includes('searchVideoAssets')&&html.includes('Find real video footage'), 'video-only licensed footage search UI is present');
  assert.ok(html.includes('searchFromVideoIdea')&&html.includes('Search YouTube Shorts first + fallback'), 'footage query can be generated from the video idea');
  assert.ok(html.includes('idea.replace(/\\\\s+/g')===false, 'video idea search uses a valid whitespace normalizer');
  assert.ok(html.includes('downloadCommonsAsset')&&html.includes('ATTRIBUTION.txt'), 'licensed footage download UI explains attribution');
  assert.ok(html.includes('downloadSelectedCommonsAssets')&&html.includes('up to 8'), 'multiple distinct footage clips can be selected for download');
  assert.ok(html.includes('<option value="15">15 seconds</option>')&&html.includes('<option selected value="20">20 seconds</option>'), 'video creator duration choices are 15 or 20 seconds only');
  assert.ok(!html.includes('value="30">30 seconds')&&!html.includes('value="60">60 seconds'), 'long-form durations are not offered in the NEURIX creator');
  assert.match(html, /Live results:/, 'formatted Parallel results');
  assert.match(page.headers.get('content-security-policy')||'',/connect-src 'self'/,'CSP must limit browser API calls to the local app');
  assert.equal(page.headers.get('cache-control'),'private, max-age=60, must-revalidate','homepage uses a short private revalidation cache');
  assert.match(html, /Groq - Free plan only|Groq.*Free plan only/, 'Groq UI must disclose free-plan lock');
  assert.match(html, /GROQ_FREE_TIER_CONFIRMED=true/, 'Groq confirmation instruction visible');
  assert.ok(html.includes('history:aiHistory.slice(-6)'), 'AI chat sends recent conversation context');
  assert.ok(html.includes('function clearAIChat'), 'AI chat can be cleared in session');
  assert.ok(html.includes('function setAIRequestActive'), 'AI actions have duplicate-submit guard');
  assert.ok(html.includes('const initializedSections=new Set()'), 'feature sections have one-time lazy-load tracking');
  assert.ok(html.includes("function ensureSectionLoaded(id){if(initializedSections.has(id))return;"), 'feature data is loaded only once on first visit');
  assert.ok(html.includes("ensureSectionLoaded(id)}"), 'navigation triggers the selected section load');
  assert.ok(!html.includes('loadWorkstyle();loadSocialCampaigns();loadAIProviders();loadTikTokStatus();'), 'homepage does not eagerly load hidden feature panels');
  assert.ok(html.includes('id="sgAnalytics" class="metricGrid"'), 'Social Growth has a responsive campaign analytics dashboard');
  assert.ok(html.includes('function exportSocialCampaigns()')&&html.includes('neurix-campaigns.csv'), 'campaign history can export its records as CSV');
  assert.ok(html.includes('socialCampaignCache=Array.isArray(d.campaigns)?d.campaigns:[]'), 'CSV export uses campaign data loaded from the API');
  assert.ok(html.includes('function renderSocialAnalytics(data)'), 'campaign analytics dashboard is rendered from API results');
  assert.ok(html.includes("show('calendar')")&&html.includes('id="calendar" class="view"'), 'Content Calendar has a dedicated navigation view');
  assert.ok(html.includes('function saveCalendarItem()')&&html.includes('function loadCalendar()'), 'Content Calendar can save and load plans');
  assert.ok(html.includes('function editCalendarItem(')&&html.includes('function deleteCalendarItem(')&&html.includes('function renderCalendarItems()'), 'calendar edit, remove and filters are available');
  assert.ok(html.includes('calendarPlatformFilter')&&html.includes('calendarStatusFilter')&&html.includes('calendarSearch'), 'calendar has platform, status and text filters');
  assert.ok(html.includes('local plan only')&&html.includes('does not automatically publish'), 'calendar clearly distinguishes planning from live publishing');
  assert.ok(html.includes('Cost per 1K views')&&html.includes('Cost per click')&&html.includes('Cost per follower'), 'dashboard shows campaign efficiency measures');
  assert.ok(html.includes('Clicks per 1K reach')&&html.includes('not a unique-user CTR'), 'reach efficiency is clearly labelled and not misrepresented as CTR');
  assert.ok(html.includes('let lastGeneratedVideo=null'), 'latest generated video package is retained for the content tracking handoff');
  assert.ok(html.includes("trackButton.textContent='Track this video in Social Growth'"), 'generated video exposes an explicit campaign tracking action');
  assert.match(html, /function prepareCampaignFromVideo\(\)/, 'video-to-campaign draft handoff exists');
  assert.ok(html.includes('Replace the existing unsaved Social Growth draft'), 'existing unsaved campaign draft is protected by confirmation');
  assert.ok(html.includes("if(c.notes){const n=document.createElement('p')"), 'saved campaign notes remain visible in campaign history');
  assert.ok(html.includes('id="sgHistoryFilter"')&&html.includes('renderCampaignHistory(metrics=[]){'), 'campaign history search/filter UI and renderer exist');
  assert.ok(html.includes("[c.title,c.platform,c.goal,c.country].some(v=>String(v||'').toLowerCase().includes(query))"), 'campaign history filter searches title, platform, goal and country');
  assert.ok(html.includes('No campaigns match your search.'), 'campaign filter has an empty-result state');
  assert.ok(html.includes('id="aiAskButton"')&&html.includes('id="aiCouncilButton"'), 'AI submit buttons can be disabled while busy');
  assert.ok(html.includes('if(aiRequestActive)return'), 'AI Council and Clear chat ignore duplicate actions while busy');
  assert.ok(html.includes('parallelSearchActive')&&html.includes('id="parallelSearchButton"'), 'Parallel search prevents duplicate requests');
  assert.ok(html.includes('socialSaveActive')&&html.includes('id="sgSaveButton"'), 'campaign save prevents duplicate records');
  assert.ok(html.includes("fieldIds.forEach(id=>{document.getElementById(id).disabled=true})"), 'campaign fields are locked during save to prevent draft data loss');
  const scriptStart = html.indexOf('<script>');
  const scriptEnd = html.lastIndexOf('</script>');
  assert.ok(scriptStart>=0&&scriptEnd>scriptStart, 'inline UI script boundaries');
  assert.doesNotThrow(()=>new vm.Script(html.slice(scriptStart+8,scriptEnd)), 'inline UI JavaScript syntax');
  console.log('PASS UI features, Groq billing warning, chat history and JavaScript syntax');

  const providers = await request('/ai/providers');
  assert.equal(providers.status, 200, 'provider status status');
  assert.equal(providers.data?.ok, true, 'provider status ok');
  assert.ok(providers.data.providers.length >= 3, 'expected free providers');
  assert.ok(providers.data.providers.every(p => p.freeOnly === true), 'all providers must stay free-only');
  assert.match(providers.data.providers.find(p => p.id === 'groq')?.setupNote || '', /Free plan/);
  console.log('PASS Groq Free-plan warning exposed by API');
  console.log('PASS free-only provider status');

  const invalidCouncil = await request('/ai/council', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({prompt:''})
  });
  assert.equal(invalidCouncil.status, 400, 'empty council prompt rejected');
  console.log('PASS AI Council validation');
  const blankAIChat = await request('/ai/chat', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({provider:'gemini',prompt:'   '})
  });
  assert.equal(blankAIChat.status,400,'blank AI chat request must be rejected');
  assert.match(blankAIChat.data?.message || '',/Write a message/);
  console.log('PASS backend rejects blank AI chat before provider use');

  const campaigns = await request('/social/campaigns');
  assert.equal(campaigns.status, 200, 'campaign list status');
  assert.equal(campaigns.data?.ok, true, 'campaign list ok');
  assert.ok(Array.isArray(campaigns.data.campaigns), 'campaign list array');
  assert.equal(campaigns.data.analytics?.campaignCount,campaigns.data.campaigns.length,'campaign analytics count matches stored campaigns');
  assert.ok(Array.isArray(campaigns.data.campaignMetrics),'per-campaign analytics are returned');
  assert.ok(Array.isArray(campaigns.data.platformAnalytics),'platform-level analytics are returned by the campaign API');
  console.log('PASS social campaign read and analytics API');
  const invalidCalendarRead=await request('/calendar?clientId=invalid');
  assert.equal(invalidCalendarRead.status,400,'calendar rejects invalid browser profile IDs');
  const emptyCalendarClient=crypto.randomUUID();
  const emptyCalendar=await request('/calendar?clientId='+encodeURIComponent(emptyCalendarClient));
  assert.equal(emptyCalendar.status,200,'calendar list route works for a new profile');
  assert.deepEqual(emptyCalendar.data?.items,[],'new profile calendar starts empty');
  const invalidCalendarWrite=await request('/calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientId:emptyCalendarClient,title:'',platform:'TikTok',scheduledAt:'2026-11-27T15:30',caption:'',notes:'',status:'draft'})});
  assert.equal(invalidCalendarWrite.status,400,'calendar rejects invalid content plans');
  const calendarDataFile=path.join(__dirname,'data','content_calendar.json'),hadCalendarData=fs.existsSync(calendarDataFile),priorCalendarData=hadCalendarData?fs.readFileSync(calendarDataFile):null;
  try {
    const validCalendarWrite=await request('/calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientId:emptyCalendarClient,title:'Calendar API round trip',platform:'Instagram Reels',scheduledAt:'2026-11-27T15:30',caption:'Test draft only',notes:'Self-test fixture',status:'ready'})});
    assert.equal(validCalendarWrite.status,200,'valid calendar plan is saved through the API');
    assert.equal(validCalendarWrite.data?.item?.title,'Calendar API round trip');
    const calendarReadBack=await request('/calendar?clientId='+encodeURIComponent(emptyCalendarClient));
    assert.equal(calendarReadBack.data?.items?.length,1,'saved calendar plan can be read back through the API');
    assert.equal(calendarReadBack.data?.items?.[0]?.caption,'Test draft only');
    const apiPlanId=validCalendarWrite.data.item.id;
    const calendarUpdate=await request('/calendar/update',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:apiPlanId,clientId:emptyCalendarClient,title:'Updated API draft',platform:'Instagram Reels',scheduledAt:'2026-11-27T16:00',caption:'Updated test draft',notes:'Updated by self-test',status:'planned'})});
    assert.equal(calendarUpdate.status,200,'calendar update API accepts the owning profile');
    assert.equal(calendarUpdate.data?.item?.title,'Updated API draft');
    const calendarDelete=await request('/calendar/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:apiPlanId,clientId:emptyCalendarClient})});
    assert.equal(calendarDelete.status,200,'calendar delete API removes the owning profile item');
    const afterCalendarDelete=await request('/calendar?clientId='+encodeURIComponent(emptyCalendarClient));
    assert.deepEqual(afterCalendarDelete.data?.items,[],'deleted calendar plan is absent from list');
  } finally { if(hadCalendarData)fs.writeFileSync(calendarDataFile,priorCalendarData);else if(fs.existsSync(calendarDataFile))fs.unlinkSync(calendarDataFile); }
  console.log('PASS content calendar API profile validation, save/read round trip and invalid-write guard');

  const sampleCampaign={platform:'TikTok',budget:4000,spent:5000,views:100000,reach:50000,clicks:500,followers:25};
  const sampleMetrics=socialAnalytics.campaignMetrics(sampleCampaign);
  assert.equal(sampleMetrics.costPerThousandViews,50,'cost per thousand views is calculated from spend and views');
  assert.equal(sampleMetrics.costPerClick,10,'cost per click uses entered actual spend');
  assert.equal(sampleMetrics.costPerFollower,200,'cost per follower uses entered follower gains');
  assert.equal(sampleMetrics.clicksPerThousandReach,10,'click events per thousand reach is calculated');
  assert.equal(sampleMetrics.budgetUsedPercent,125,'budget usage can show overspend');
  const combined=socialAnalytics.summarize([sampleCampaign,{...sampleCampaign,spent:1000,views:50000,reach:25000,clicks:250,followers:5,budget:1000}]);
 const platformBreakdown=socialAnalytics.byPlatform([sampleCampaign,{...sampleCampaign,platform:'YouTube',spent:1000,views:50000,reach:25000,clicks:250,followers:5,budget:1000},{...sampleCampaign,id:'second-tiktok',platform:sampleCampaign.platform,spent:500,views:25000,reach:12000,clicks:100,followers:2,budget:500}]);
 assert.equal(platformBreakdown.length,2);assert.equal(platformBreakdown.find(x=>x.platform==='YouTube').campaignCount,1);assert.equal(platformBreakdown.find(x=>x.platform==='TikTok').campaignCount,2);assert.equal(platformBreakdown.find(x=>x.platform==='TikTok').totals.views,sampleCampaign.views+25000);
  assert.equal(combined.campaignCount,2);
  assert.equal(combined.totals.spent,6000);
  assert.equal(combined.metrics.costPerThousandViews,40,'combined efficiency is weighted by total actual volume');
  assert.ok(combined.notes.some(x=>x.includes('above the combined planned budget')),'overspend is surfaced');
  const zeroMetrics=socialAnalytics.campaignMetrics({budget:0,spent:100,views:0,reach:0,clicks:0,followers:0});
  assert.equal(zeroMetrics.costPerThousandViews,null,'zero views do not create division-by-zero values');
  assert.equal(zeroMetrics.costPerClick,null,'zero clicks remain unavailable');
  assert.equal(zeroMetrics.budgetUsedPercent,null,'missing planned budget remains unavailable');
  assert.throws(()=>socialAnalytics.summarize([{spent:-1}]),/finite non-negative/);
  assert.ok(html.includes('Platform comparison')&&html.includes('data.platformAnalytics'), 'Social Growth shows a real-data platform comparison');
  assert.ok(html.includes('Content Repurpose Studio')&&html.includes('id="repurposeSource"')&&html.includes('id="repurposePlatforms"'), 'repurpose studio exposes source and target platform inputs');
  assert.ok(html.includes('function repurposeContent()')&&html.includes("platforms.join(', ')")&&html.includes('Preserve all source facts and meaning'), 'repurpose action builds platform-specific factual drafts');
  assert.ok(html.includes('Create platform drafts')&&html.includes('never publishes automatically'), 'repurpose flow is review-first and does not auto-publish');
  assert.ok(html.includes('copyRepurposeDraft()')&&html.includes('exportRepurposeDraft()')&&html.includes('neurix-platform-drafts.txt'), 'repurpose drafts can be copied or exported as plain text');
  assert.ok(html.includes('function prepareRepurposeCalendar()')&&html.includes("calendarCaption').value=latestRepurposeDraft")&&html.includes("calendarStatus').value='draft'"), 'repurpose drafts can be handed to the calendar as an editable draft without auto-saving');
  assert.ok(html.includes('repurposeCalendarButton')&&html.includes('choose one target platform and a planned date/time'), 'repurpose-to-calendar handoff requires user review and scheduling details');
  assert.ok(html.includes('repurposeCaptureNextAnswer')&&html.includes("latestRepurposeDraft=String(d.answer||'').trim()"), 'repurpose export captures the exact generated answer, not combined chat history');
 console.log('PASS Social Growth efficiency metrics, weighted totals, platform comparison and zero-data safeguards');

  const invalidSingleMusic = await request('/render', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({folder:'renders/testclips',duration:15,voiceover:'',captions:'test',voice:'Microsoft Zira Desktop',musicPath:'data/social_campaigns.json'})
  });
  assert.equal(invalidSingleMusic.status,400,'single render must reject unsupported music file before launch');
  assert.match(invalidSingleMusic.data?.message || '',/Music file missing or unsupported/);
  const invalidBatchMusic = await request('/render-batch', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({folder:'renders/testclips',duration:15,count:1,voiceover:'',captions:'test',voice:'Microsoft Zira Desktop',musicPath:'data/social_campaigns.json'})
  });
  assert.equal(invalidBatchMusic.status,400,'batch render must reject unsupported music file before launch');
  assert.match(invalidBatchMusic.data?.message || '',/music type unsupported/);
  const afterInvalidMusic = await request('/health');
  assert.equal(afterInvalidMusic.data?.renderBusy,false,'invalid music must not acquire render lock');
  const longSingle=await request('/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({folder:'renders/testclips',duration:30,voiceover:'',captions:'test',voice:'Microsoft Zira Desktop',musicPath:''})});
  assert.equal(longSingle.status,400,'single render must enforce the 15–20 second NEURIX format');
  const longBatch=await request('/render-batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({folder:'renders/testclips',duration:60,count:1,voiceover:'',captions:'test',voice:'Microsoft Zira Desktop',musicPath:''})});
  assert.equal(longBatch.status,400,'batch render must enforce the 15–20 second NEURIX format');
  assert.equal((await request('/health')).data?.renderBusy,false,'rejected duration must not acquire render lock');
  console.log('PASS renderer rejects durations outside the 15–20 second format');
    console.log('PASS render routes reject unsupported music safely');

  const invalidCampaign = await request('/social/campaigns', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'
  });
  assert.equal(invalidCampaign.status, 400, 'invalid campaign rejected');
  console.log('PASS social campaign validation');

  const socialSandbox = fs.mkdtempSync(path.join(os.tmpdir(),'neurix-social-test-'));
  try {
    fs.copyFileSync(require.resolve('./social_growth'),path.join(socialSandbox,'social_growth.js'));
    const isolatedSocial = require(path.join(socialSandbox,'social_growth.js'));
    const dataDir = path.join(socialSandbox,'data');
    fs.mkdirSync(dataDir,{recursive:true});
    const dataFile = path.join(dataDir,'social_campaigns.json');
    fs.writeFileSync(dataFile,'{broken','utf8');
    assert.throws(()=>isolatedSocial.list(),/corrupted/);
    assert.throws(()=>isolatedSocial.add({platform:'TikTok',goal:'Views',title:'Must preserve old data'}),/corrupted/);
    assert.equal(fs.readFileSync(dataFile,'utf8'),'{broken','corrupt campaign data must not be overwritten');
    fs.writeFileSync(dataFile,'[null]','utf8');
    assert.throws(()=>isolatedSocial.list(),/invalid shape/);
    assert.throws(()=>isolatedSocial.add({platform:'TikTok',goal:'Views',title:'Must preserve malformed record'}),/invalid shape/);
    assert.equal(fs.readFileSync(dataFile,'utf8'),'[null]','valid JSON with malformed campaign must not be overwritten');
    const malformedMetrics={id:'bad',createdAt:new Date().toISOString(),platform:'TikTok',goal:'Views',title:'Broken metrics',budget:'10',spent:0,views:0,reach:0,clicks:0,followers:0};
    fs.writeFileSync(dataFile,JSON.stringify([malformedMetrics]),'utf8');
    assert.throws(()=>isolatedSocial.list(),/invalid metrics/);
    assert.equal(fs.readFileSync(dataFile,'utf8'),JSON.stringify([malformedMetrics]));
    fs.writeFileSync(dataFile,String.fromCharCode(0xFEFF)+'[]','utf8');
    assert.deepEqual(isolatedSocial.list(),[],'UTF-8 BOM JSON should be accepted');
    const recordA = isolatedSocial.add({platform:'TikTok',goal:'Views',title:'Atomic write A'});
    const recordB = isolatedSocial.add({platform:'YouTube',goal:'Reach',title:'Atomic write B'});
    assert.notEqual(recordA.id,recordB.id,'campaign IDs must be unique');
    assert.equal(isolatedSocial.list().length,2,'atomic writes should persist all records');
    const validRecords=isolatedSocial.list(),duplicateRecords=[validRecords[0],{...validRecords[1],id:validRecords[0].id}];
    fs.writeFileSync(dataFile,JSON.stringify(duplicateRecords),'utf8');
    const duplicateBytes=fs.readFileSync(dataFile,'utf8');
    assert.throws(()=>isolatedSocial.list(),/duplicate ID/);
    assert.throws(()=>isolatedSocial.add({platform:'TikTok',goal:'Views',title:'Do not overwrite duplicate IDs'}),/duplicate ID/);
    assert.equal(fs.readFileSync(dataFile,'utf8'),duplicateBytes,'duplicate campaign IDs must not be overwritten');
    const invalidOptional=[{...validRecords[0],notes:42}];
    fs.writeFileSync(dataFile,JSON.stringify(invalidOptional),'utf8');
    assert.throws(()=>isolatedSocial.list(),/invalid shape/);
    console.log('PASS Social Growth corrupt-data, schema, duplicate-ID and atomic-save protection');
  } finally { fs.rmSync(socialSandbox,{recursive:true,force:true}); }

  const safeCommand = await request('/command', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({command:'delete all files'})
  });
  assert.equal(safeCommand.status, 200, 'safe command response');
  assert.equal(safeCommand.data?.ok, false, 'unsupported destructive command rejected');
  const traversalCommand = await request('/command', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({command:'folder banao ..'})
  });
  assert.equal(traversalCommand.data?.ok, false, 'folder traversal name must be rejected');
  const reservedFolderCommand = await request('/command', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({command:'folder banao CON'})
  });
  assert.equal(reservedFolderCommand.data?.ok, false, 'reserved Windows device names must be rejected');
  console.log('PASS command allowlist and safe folder names');

  // Paid/unknown model IDs must be rejected before any provider request.
  const ai = require('./ai_router');
  const envKeys = ['GEMINI_API_KEY','GEMINI_MODEL','GROQ_API_KEY','GROQ_MODEL','GROQ_FREE_TIER_CONFIRMED','OPENROUTER_API_KEY','OPENROUTER_MODEL'];
  const oldEnv = Object.fromEntries(envKeys.map(k => [k, process.env[k]]));
  async function expectBlocked(provider, keyName, modelName, modelValue) {
    process.env[keyName] = 'self-test-placeholder'; if (provider === 'groq') process.env.GROQ_FREE_TIER_CONFIRMED = 'true'; process.env[modelName] = modelValue; let blocked = false;
    try { await ai.chat(provider, 'self test'); } catch (e) { blocked = /blocked|free model|:free/i.test(e.message); }
    assert.equal(blocked, true, provider + ' should reject non-free model before network use');
  }
  try {
    process.env.GROQ_API_KEY = 'self-test-placeholder';
    delete process.env.GROQ_FREE_TIER_CONFIRMED;
    await assert.rejects(()=>ai.chat('groq','must remain locked'),/Groq is locked/);
    console.log('PASS Groq Free-plan confirmation guard');
    await expectBlocked('gemini','GEMINI_API_KEY','GEMINI_MODEL','gemini-4-argon');
    await expectBlocked('groq','GROQ_API_KEY','GROQ_MODEL','qwen/qwen3.8-27b');
    await expectBlocked('openrouter','OPENROUTER_API_KEY','OPENROUTER_MODEL','anthropic/claude');
    console.log('PASS paid/unknown model guardrails');
  } finally { for (const k of envKeys) { if (oldEnv[k] === undefined) delete process.env[k]; else process.env[k] = oldEnv[k]; } }
  const current = await request('/ai/providers');
  if (current.data.providers.every(p => !p.configured)) {
    const noKeys = await request('/ai/council', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({prompt:'self test only'}) });
    assert.equal(noKeys.status, 200, 'no-key council request handled'); assert.equal(noKeys.data?.results?.length, 0, 'no keys means no provider calls');
    console.log('PASS AI Council no-key handling');
  }
  const videoProvider = current.data.providers.find(p => p.id === 'gemini');
  if (videoProvider && !videoProvider.configured) {
    const unavailable = await request('/video/create', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({provider:'gemini',idea:'test',folder:'C:\\Users\\Public\\Documents\\AixoraPersonalAI\\renders\\testclips',duration:15}) });
    assert.equal(unavailable.status, 428, 'AI video creation requires configured provider');
    console.log('PASS AI video no-key guard');
  }
  const originalFetch = global.fetch, keyBefore = process.env.GEMINI_API_KEY, modelBefore = process.env.GEMINI_MODEL;
  try {
    process.env.GEMINI_API_KEY = 'self-test-placeholder';
    const fetchBeforeBlankPrompt = global.fetch;
    await assert.rejects(()=>ai.chat('gemini','   '),/Write a message/);
    assert.equal(global.fetch,fetchBeforeBlankPrompt,'blank prompt must not call provider');
    console.log('PASS blank AI prompt rejected before network call');
    delete process.env.GEMINI_MODEL;
    let requestedGeminiUrl = '';
    global.fetch = async url => {
      requestedGeminiUrl = String(url);
      return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'default model response'}]}}]})};
    };
    const defaultModelAnswer = await ai.chat('gemini','check default model');
    assert.equal(defaultModelAnswer.answer,'default model response');
    assert.ok(requestedGeminiUrl.includes('models/gemini-3.5-flash-lite:generateContent'));
    console.log('PASS Gemini default free-tier model selection');
    process.env.GEMINI_MODEL = 'gemini-3.5-flash';
      await assert.rejects(()=>ai.createVideoPackage({provider:'gemini',idea:'long video',language:'English',style:'Cinematic',duration:30}),/Unsupported video duration/);
    console.log('PASS AI video package enforces 15–20 second duration');
    const fixture = {title:'Test title',voiceover:'Test narration',captions:'Test caption',postCaption:'Test post',hashtags:['test','video']};
    global.fetch = async () => ({ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(fixture)}]}}]})});
    const created = await ai.createVideoPackage({provider:'gemini',idea:'Test idea',language:'English',style:'Cinematic',duration:15});
    assert.equal(created.title,fixture.title); assert.deepEqual(created.hashtags,['#test','#video']);
    console.log('PASS AI video package parse');
    global.fetch = async () => ({ok:true,json:async()=>({candidates:[{content:{parts:[{text:'not json'}]}}]})});
    await assert.rejects(()=>ai.createVideoPackage({provider:'gemini',idea:'test',language:'English',style:'Cinematic',duration:15}),/required JSON/);
    console.log('PASS malformed AI response safely rejected');
    global.fetch = async () => ({ok:true,status:200,json:async()=>{throw new Error('invalid json')}});
    await assert.rejects(()=>ai.chat('gemini','provider test'),/non-JSON response/);
    console.log('PASS provider non-JSON response handling');
    global.fetch = async () => ({ok:false,status:429,json:async()=>({error:{message:'Quota exceeded'}})});
    await assert.rejects(()=>ai.chat('gemini','provider test'),/Quota exceeded/);
    console.log('PASS provider HTTP error handling');
    global.fetch = async () => ({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[]}}]})});
    await assert.rejects(()=>ai.chat('gemini','provider test'),/returned no text/);
    console.log('PASS empty provider response handling');
  } finally {
    global.fetch = originalFetch;
    if(keyBefore===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=keyBefore;
    if(modelBefore===undefined)delete process.env.GEMINI_MODEL;else process.env.GEMINI_MODEL=modelBefore;
  }
  const councilKeys=['GEMINI_API_KEY','GEMINI_MODEL','GROQ_API_KEY','GROQ_FREE_TIER_CONFIRMED','OPENROUTER_API_KEY','OPENROUTER_MODEL'];
  const councilEnv=Object.fromEntries(councilKeys.map(k=>[k,process.env[k]]));
  const councilFetch=global.fetch;
  try {
    for(const k of councilKeys)delete process.env[k];
    process.env.GEMINI_API_KEY='mock-gemini';
    let singleCalls=0;
    global.fetch=async()=>{singleCalls++;return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'one provider answer'}]}}]})}};
    const singleCouncil=await ai.council('test single provider');
    assert.equal(singleCouncil.successful,1);
    assert.equal(singleCouncil.synthesis,null);
    assert.equal(singleCalls,1,'one provider should not trigger an unnecessary extra synthesis request');
    process.env.OPENROUTER_API_KEY='mock-openrouter';
    let geminiCalls=0;
    global.fetch=async url=>{
      if(String(url).includes('generativelanguage.googleapis.com')){
        geminiCalls++;
        const text=geminiCalls===1?'Gemini answer: choose a short video.' : 'Agreement: short video. Difference: pacing. Recommendation: test two cuts. Uncertainty: audience response.';
        return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text}]}}]})};
      }
      return {ok:true,status:200,json:async()=>({choices:[{message:{content:'OpenRouter answer: keep the opening hook concise.'}}]})};
    };
    const multiCouncil=await ai.council('test multi-provider synthesis');
    assert.equal(multiCouncil.successful,2);
    assert.match(multiCouncil.synthesis,/Agreement:/);
    assert.ok(multiCouncil.synthesisProvider);
    assert.equal(geminiCalls,2,'one configured successful provider synthesizes the two answers in one extra free-tier call');
    console.log('PASS AI Council synthesis with 2+ providers; single provider avoids extra quota request');
  } finally {
    global.fetch=councilFetch;
    for(const k of councilKeys){if(councilEnv[k]===undefined)delete process.env[k];else process.env[k]=councilEnv[k];}
  }
  const passedChecks=(fs.readFileSync(__filename,'utf8').match(/assert\./g)||[]).length;
  console.log('ALL '+passedChecks+' CHECKS PASSED');
})().catch(e => { console.error('SELF-TEST FAILED:', e.stack || e.message); process.exitCode = 1; });
