[Reading 78 lines from start (total: 78 lines, 0 remaining)]

'use strict';
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const run = promisify(execFile);
const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.m4v']);
function validVideoPath(file) {
  return typeof file === 'string' && fs.existsSync(file) && fs.statSync(file).isFile() && VIDEO_EXT.has(path.extname(file).toLowerCase());
}
async function probeVideo(file) {
  if (!validVideoPath(file)) throw new Error('Uploaded video is missing or unsupported.');
  const { stdout } = await run('ffprobe', ['-v','error','-show_entries','format=duration:stream=codec_type,width,height','-of','json',file], { windowsHide:true, timeout:30000, maxBuffer:1024*1024 });
  const data = JSON.parse(stdout);
  const duration = Number(data.format && data.format.duration);
  if (!Number.isFinite(duration) || duration < 15) throw new Error('Video must be at least 15 seconds long.');
  const video = (data.streams || []).find(s => s.codec_type === 'video');
  if (!video) throw new Error('No video stream was found.');
  return { duration, width:Number(video.width)||null, height:Number(video.height)||null };
}
async function detectScenes(file) {
  if (!validVideoPath(file)) throw new Error('Uploaded video is missing or unsupported.');
  let stderr = '';
  try {
    const result = await run('ffmpeg', ['-hide_banner','-i',file,'-vf',"select='gt(scene,0.25)',showinfo",'-an','-f','null','-'], { windowsHide:true, timeout:180000, maxBuffer:8*1024*1024 });
    stderr = result.stderr || '';
  } catch (error) {
    stderr = String(error.stderr || '');
    if (!stderr.includes('pts_time:')) throw new Error('Scene analysis failed: ' + String(error.message||'FFmpeg error').slice(0,300));
  }
  const times = [...stderr.matchAll(/pts_time:([0-9]+(?:\.[0-9]+)?)/g)].map(m=>Number(m[1])).filter(Number.isFinite);
  return [...new Set(times.map(t=>Math.round(t*100)/100))].sort((a,b)=>a-b);
}
function suggestSegments(duration, sceneTimes, clipDuration=20, maxClips=5) {
  if (!Number.isFinite(duration) || duration < 15) throw new Error('Source video must be at least 15 seconds.');
  if (![15,20].includes(clipDuration)) throw new Error('Clip duration must be 15 or 20 seconds.');
  const maxStart = Math.max(0, duration-clipDuration);
  const starts = new Set([0, maxStart]);
  for (const t of sceneTimes) {
    if (t >= 0 && t <= duration) starts.add(Math.max(0, Math.min(maxStart, t-clipDuration*0.35)));
  }
  for (let i=1;i<Math.min(12,Math.ceil(duration/clipDuration));i++) starts.add(Math.min(maxStart, i*clipDuration));
  const ranked = [...starts].map(start=>{
    const end=start+clipDuration;
    const changes=sceneTimes.filter(t=>t>=start+1&&t<=end-1).length;
    return {start:Number(start.toFixed(2)),end:Number(end.toFixed(2)),duration:clipDuration,sceneChanges:changes,score:Math.round((changes*10+Math.min(9,sceneTimes.filter(t=>t>=start&&t<=end).length))*10)/10};
  }).sort((a,b)=>b.score-a.score||a.start-b.start);
  const chosen=[];
  for(const item of ranked){
    if(chosen.every(x=>item.end<=x.start+1||item.start>=x.end-1)){
      chosen.push(item);
      if(chosen.length>=maxClips)break;
    }
  }
  if(chosen.length<Math.min(maxClips,Math.max(1,Math.floor(duration/clipDuration)))) {
    for(const item of ranked.sort((a,b)=>a.start-b.start)){
      if(chosen.every(x=>item.end<=x.start+1||item.start>=x.end-1)){
        chosen.push(item);
        if(chosen.length>=maxClips)break;
      }
    }
  }
  return chosen.sort((a,b)=>a.start-b.start).map((x,i)=>({...x,index:i+1}));
}
async function renderSegment(file, segment, output) {
  if (!validVideoPath(file)) throw new Error('Uploaded video is missing or unsupported.');
  if (!segment || !Number.isFinite(segment.start) || ![15,20].includes(Number(segment.duration)) || segment.start<0) throw new Error('Invalid clip selection.');
  const meta=await probeVideo(file);
  if(segment.start+segment.duration>meta.duration+0.1) throw new Error('Selected clip extends beyond the source video.');
  await run('ffmpeg',['-y','-hide_banner','-ss',String(segment.start),'-i',file,'-t',String(segment.duration),'-vf','scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',output],{windowsHide:true,timeout:240000,maxBuffer:4*1024*1024});
  const stat=fs.statSync(output);
  if(stat.size<1024) throw new Error('Rendered clip is empty.');
  const {stdout}=await run('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',output],{windowsHide:true,timeout:30000,maxBuffer:1024*1024});
  const actual=Number(stdout.trim());
  if(!Number.isFinite(actual)||Math.abs(actual-segment.duration)>1) throw new Error('Rendered clip duration verification failed.');
  return {output,size:stat.size,duration:actual,verified:true,resolution:'1080x1920'};
}
module.exports={validVideoPath,probeVideo,detectScenes,suggestSegments,renderSegment,VIDEO_EXT};

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]