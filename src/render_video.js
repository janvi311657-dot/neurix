// NEURIX vertical short-form renderer. Real source clips only; no footage is generated here.
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ffmpeg = 'ffmpeg';
const tempFiles = new Set();
let activeTempDir = null;
process.on('exit', () => {
  for (const file of tempFiles) { try { fs.rmSync(file, { force: true }); } catch {} }
  if (activeTempDir) { try { fs.rmSync(activeTempDir, { recursive: true, force: true }); } catch {} }
});
function run(args) {
  const r = cp.spawnSync(ffmpeg, args, { cwd: __dirname, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 });
  if (r.status !== 0) throw Error((r.stderr || r.stdout || 'FFmpeg failed').slice(-3000));
}
function mediaDuration(file) {
  const r = cp.spawnSync('ffprobe', ['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',file], { encoding: 'utf8', windowsHide: true });
  const n = Number((r.stdout || '').trim());
  return Number.isFinite(n) ? n : 0;
}
function stamp(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000), z = ms % 1000;
  return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0') + ',' + String(z).padStart(3,'0');
}
function relFilter(file) {
  return path.relative(__dirname, file).replace(/\\/g, '/').replace(/:/g, '\\:');
}
function main() {
  const folder = process.argv[2], duration = Number(process.argv[3] || 20), out = process.argv[4] || path.join(__dirname,'renders','NEURIX_video.mp4');
  const voiceText = (process.argv[5] || '').trim(), captionText = (process.argv[6] || voiceText).trim();
  const voiceName = (process.argv[7] || 'Microsoft Zira Desktop').trim(), variant = Number(process.argv[8] || 0);
  const musicPath = (process.argv[9] || '').trim(), titleText = (process.argv[10] || '').replace(/[\r\n\t<>]/g,' ').trim().slice(0,120);
  const sceneCountArg = Number(process.argv[11] || 0);
  if (!folder || ![15,20].includes(duration) || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) throw Error('Invalid clips folder or duration.');
  let clips = fs.readdirSync(folder).map(x => path.join(folder,x)).filter(x => fs.statSync(x).isFile() && /\.(mp4|mov|mkv|webm)$/i.test(x)).sort().filter(x => path.resolve(x) !== path.resolve(out));
  if (!clips.length) throw Error('No supported video clips found.');
  if (sceneCountArg) {
    if (!Number.isInteger(sceneCountArg) || sceneCountArg < 1 || sceneCountArg > 8) throw Error('Scene count must be 1 to 8.');
    if (clips.length < sceneCountArg) throw Error('Exactly ' + sceneCountArg + ' unique video clips are required; found ' + clips.length + '. No footage will be duplicated.');
    clips = clips.slice(0, sceneCountArg);
  }
  if (clips.length > 1) { const shift = ((variant % clips.length) + clips.length) % clips.length; clips = clips.slice(shift).concat(clips.slice(0,shift)); if (variant % 2) clips.reverse(); }
  if (musicPath && (!fs.existsSync(musicPath) || !/\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(musicPath))) throw Error('Music file missing or unsupported. Use MP3/WAV/M4A/AAC/OGG/FLAC.');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const temp = path.join(__dirname,'renders','temp',path.basename(path.dirname(out)) + '_' + path.basename(out) + '_' + process.pid);
  activeTempDir = temp; fs.mkdirSync(temp, { recursive: true });
  const trans = clips.length > 1 ? 1.0 : 0;
  const per = (duration + (clips.length - 1) * trans) / clips.length;
  const looks = ['eq=contrast=1.04:saturation=1.08','eq=contrast=1.08:saturation=1.16','eq=contrast=1.02:saturation=0.94','eq=contrast=1.10:saturation=1.04'];
  const parts = [];
  clips.forEach((f,i) => {
    const p = path.join(temp,'v_' + i + '.mp4'), sourceDuration = mediaDuration(f);
    const maxStart = Math.max(0, sourceDuration - Math.min(per,sourceDuration));
    const start = maxStart > 0 ? ((variant * 0.618033 + i * 0.271828) % 1) * maxStart : 0;
    parts.push(p); tempFiles.add(p);
    run(['-y','-stream_loop','-1','-ss',String(start.toFixed(3)),'-i',f,'-t',String(per),
      '-vf','scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,' + looks[((variant % 4) + 4) % 4] + ',fps=30,setsar=1',
      '-an','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p',p]);
  });
  const raw = path.join(temp,'base.mp4'); tempFiles.add(raw);
  if (parts.length === 1) run(['-y','-i',parts[0],'-t',String(duration),'-c','copy',raw]);
  else {
    const args = ['-y']; parts.forEach(p => args.push('-i',p));
    let graph = '', last = '0:v';
    for (let i=1;i<parts.length;i++) { const next='xf'+i, offset=i*per-i*trans; graph += '['+last+']['+i+':v]xfade=transition=fade:duration='+trans.toFixed(3)+':offset='+offset.toFixed(3)+'['+next+'];'; last=next; }
    graph += '['+last+']format=yuv420p[v]';
    args.push('-filter_complex',graph,'-map','[v]','-t',String(duration),'-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p',raw);
    run(args);
  }
  let voice = null, titleFile = null;
  const captionOverlays = [];
  if (voiceText) {
    voice = path.join(temp,'voice.wav'); tempFiles.add(voice);
    const p = cp.spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'voiceover.ps1'),'-Text',voiceText,'-OutputPath',voice,'-VoiceName',voiceName],{cwd:__dirname,encoding:'utf8',windowsHide:true});
    if (p.status !== 0) throw Error((p.stderr || p.stdout || 'Voiceover failed').slice(-1200));
    const voiceDuration = mediaDuration(voice);
    if (voiceDuration > duration + 0.25) throw Error('Voiceover is too long (' + voiceDuration.toFixed(1) + 's). Shorten the script so speech fits within ' + duration + ' seconds.');
  }
  if (captionText) {
    const words = captionText.replace(/[\r\n]/g,' ').split(/\s+/).filter(Boolean), chunks = [];
    for (let i=0;i<words.length;i+=5) chunks.push(words.slice(i,i+5).join(' '));
    const captionDuration = voice ? Math.min(duration,Math.max(1,mediaDuration(voice))) : duration;
    const weights = chunks.map(line => Math.max(1,line.length)), totalWeight = weights.reduce((a,b) => a+b,0);
    let cursor = 0;
    chunks.forEach((line,i) => {
      const start = captionDuration * cursor / totalWeight; cursor += weights[i];
      const end = i === chunks.length - 1 ? captionDuration : captionDuration * cursor / totalWeight;
      const file = path.join(temp,'caption_' + i + '.txt');
      fs.writeFileSync(file,line,'utf8'); tempFiles.add(file);
      captionOverlays.push({ file, start, end });
    });
  }
  if (titleText) { titleFile = path.join(temp,'title.txt'); fs.writeFileSync(titleFile,titleText,'utf8'); tempFiles.add(titleFile); }
  const hasAudio = !!voice || !!musicPath;
  if (captionOverlays.length || titleFile || hasAudio) {
    const args = ['-y','-i',raw]; let voiceIndex=-1,musicIndex=-1;
    if (voice) { voiceIndex=1; args.push('-i',voice); }
    if (musicPath) { musicIndex=voice ? 2 : 1; args.push('-stream_loop','-1','-i',musicPath); }
    const visualFilters = [];
    const fontFile = 'C\\:/Windows/Fonts/arialbd.ttf';
    captionOverlays.forEach(c => {
      const rel = relFilter(c.file);
      visualFilters.push("drawtext=fontfile='" + fontFile + "':textfile='" + rel + "':fontcolor=white:fontsize=38:borderw=3:bordercolor=black:box=1:boxcolor=black@0.45:boxborderw=12:x=(w-text_w)/2-80:y=1080:enable='between(t\\," + c.start.toFixed(3) + "\\," + c.end.toFixed(3) + ")'");
    });
    if (titleFile) {
      const rel = relFilter(titleFile);
      visualFilters.push("drawtext=fontfile='" + fontFile + "':textfile='" + rel + "':fontcolor=white:fontsize=52:box=1:boxcolor=black@0.65:boxborderw=16:x=(w-text_w)/2:y=500:enable='lt(t\\,3.8)'");
    }
    if (visualFilters.length) args.push('-vf',visualFilters.join(','));
    args.push('-map','0:v:0');
    if (voice && musicPath) {
      args.push('-filter_complex','['+voiceIndex+':a]apad=pad_dur='+duration+',atrim=0:'+duration+',volume=1.0[vo];['+musicIndex+':a]volume=0.14,atrim=0:'+duration+',afade=t=in:st=0:d=1,afade=t=out:st='+Math.max(0,duration-1)+':d=1[bg];[vo][bg]amix=inputs=2:duration=longest:dropout_transition=2,loudnorm=I=-16:TP=-1.5:LRA=11[a]','-map','[a]');
    } else if (voice) args.push('-map',voiceIndex+':a:0','-af','apad,atrim=0:'+duration+',loudnorm=I=-16:TP=-1.5:LRA=11');
    else if (musicPath) args.push('-map',musicIndex+':a:0','-af','atrim=0:'+duration+',volume=0.18,afade=t=in:st=0:d=1,afade=t=out:st='+Math.max(0,duration-1)+':d=1,loudnorm=I=-18:TP=-2');
    if (hasAudio) args.push('-c:a','aac','-b:a','160k','-t',String(duration)); else args.push('-an');
    args.push('-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',out);
    run(args);
  } else fs.copyFileSync(raw,out);
  if (voice) fs.rmSync(voice,{force:true});
  for (const c of captionOverlays) fs.rmSync(c.file,{force:true});
  if (titleFile) fs.rmSync(titleFile,{force:true});
  fs.rmSync(raw,{force:true}); for (const p of parts) fs.rmSync(p,{force:true});
  if (!fs.existsSync(out) || fs.statSync(out).size < 1024) throw Error('Final output file missing or unexpectedly small.');
  const finalDuration = mediaDuration(out);
  if (!finalDuration || Math.abs(finalDuration-duration) > 1) throw Error('Final output duration validation failed: ' + finalDuration + ' seconds.');
  console.log(JSON.stringify({ok:true,output:out,clipCount:clips.length,sceneCount:clips.length,duration,verifiedDuration:finalDuration,verified:true,resolution:'1080x1920',fps:30,voiceover:!!voiceText,captions:!!captionText,captionsTiming:'voice-duration weighted timed overlays',titleOverlay:!!titleText,titleText,music:!!musicPath,transition:trans?'crossfade':'none',transitionSeconds:trans,variant}));
}
try { main(); } catch (e) { console.error(e.message); process.exit(1); }

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]