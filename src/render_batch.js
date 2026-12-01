// Sequential batch renderer; bounded one-at-a-time encoding.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const [folder,durationArg,countArg,voiceText='',captionText='',voiceName='Microsoft Zira Desktop',musicPath='',titleText='',sceneCountArg='0']=process.argv.slice(2);
const duration=Number(durationArg),count=Number(countArg);
if(!folder||![15,20].includes(duration)||!Number.isInteger(count)||count<1||count>50)throw Error('Invalid folder, duration or batch count (1-50).');
if(!fs.existsSync(folder)||!fs.statSync(folder).isDirectory())throw Error('Input folder does not exist.');
if(!['Microsoft David Desktop','Microsoft Zira Desktop'].includes(voiceName))throw Error('Unsupported Windows voice.');
if(musicPath&&(!fs.existsSync(musicPath)||!fs.statSync(musicPath).isFile()||!['.mp3','.wav','.m4a','.aac','.ogg','.flac'].includes(path.extname(musicPath).toLowerCase())))throw Error('Music file missing or unsupported. Use MP3/WAV/M4A/AAC/OGG/FLAC.');
const outDir=path.join(__dirname,'renders','batch_'+Date.now());fs.mkdirSync(outDir,{recursive:true});
const renderer=path.join(__dirname,'render_video.js'),manifest=[],manifestPath=path.join(outDir,'manifest.json');
function fail(index,message,actual) {
 const report={ok:false,count,duration,outputDir:outDir,completed:index,failed:index+1,music:!!musicPath,titleOverlay:!!titleText,titleText,videos:manifest,error:message,...(actual===undefined?{}:{actualDuration:actual})};
 fs.writeFileSync(manifestPath,JSON.stringify(report,null,2));
 console.error(JSON.stringify(report));
 process.exit(1);
}
for(let i=0;i<count;i++){
 const out=path.join(outDir,'NEURIX_'+String(i+1).padStart(2,'0')+'.mp4');
 const args=[renderer,folder,String(duration),out,voiceText,captionText,voiceName,String(i),musicPath,titleText,String(sceneCountArg)];
 const r=cp.spawnSync('node',args,{cwd:__dirname,encoding:'utf8',windowsHide:true,timeout:900000});
 if(r.status!==0)fail(i,(r.error?.message||r.stderr||r.stdout||'Render failed').slice(-1600));
 if(!fs.existsSync(out)||fs.statSync(out).size<1024)fail(i,'Output file missing or unexpectedly small: '+out);
 const probe=cp.spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',out],{encoding:'utf8',windowsHide:true,timeout:30000});const actual=Number((probe.stdout||'').trim());if(probe.status!==0||!Number.isFinite(actual)||Math.abs(actual-duration)>1)fail(i,probe.error?.message||'Output duration validation failed.',actual);
 manifest.push({file:out,duration,actualDuration:actual,verified:true,variant:i,sceneCount:Number(sceneCountArg)||null,music:!!musicPath,titleOverlay:!!titleText,titleText,sourceFolder:folder});
 console.log('DONE '+(i+1)+'/'+count+' '+out);
}
fs.writeFileSync(manifestPath,JSON.stringify({ok:true,count,duration,outputDir:outDir,music:!!musicPath,videos:manifest},null,2));
console.log(JSON.stringify({ok:true,count,duration,outputDir:outDir,music:!!musicPath,titleOverlay:!!titleText,titleText}));

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]