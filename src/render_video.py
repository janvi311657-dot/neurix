import sys, os, subprocess, tempfile, json
from pathlib import Path

def run(cmd):
    p=subprocess.run(cmd,capture_output=True,text=True)
    if p.returncode:
        raise RuntimeError((p.stderr or p.stdout)[-1200:])
    return p.stdout

def main():
    if len(sys.argv)<4:
        print(json.dumps({"ok":False,"error":"Usage: render_video.py clips_folder duration output.mp4"}));return
    folder=Path(sys.argv[1]).expanduser()
    duration=int(sys.argv[2]); out=Path(sys.argv[3])
    if duration not in (15,20,30,60): raise ValueError("Unsupported duration")
    files=[f for f in folder.iterdir() if f.suffix.lower() in (".mp4",".mov",".mkv",".webm") and f.is_file()]
    files.sort()
    if not files: raise ValueError("No video clips found in folder")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp); segments=[]; each=max(3,duration//len(files))
        for i,f in enumerate(files):
            seg=tmp/f"seg{i}.mp4"; segments.append(seg)
            run(["ffmpeg","-y","-i",str(f),"-t",str(each),"-vf","scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30","-an","-c:v","libx264","-preset","veryfast","-pix_fmt","yuv420p",str(seg)])
        lst=tmp/"concat.txt"
        lst.write_text("\n".join("file '"+str(x).replace("\\","/")+"' " for x in segments),encoding="utf-8")
        run(["ffmpeg","-y","-f","concat","-safe","0","-i",str(lst),"-t",str(duration),"-c","copy",str(out)])
    print(json.dumps({"ok":True,"output":str(out),"clips":len(files),"duration":duration,"resolution":"1080x1920"}))
if __name__=="__main__":
    try: main()
    except Exception as e: print(json.dumps({"ok":False,"error":str(e)}));sys.exit(1)

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]