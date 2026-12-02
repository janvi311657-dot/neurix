from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, quote_plus
from pathlib import Path
import json, os, subprocess, webbrowser, re
from datetime import datetime

HOST, PORT = "127.0.0.1", 8765
HOME = Path.home()
FOLDERS = {"desktop": HOME / "Desktop", "downloads": HOME / "Downloads", "documents": HOME / "Documents"}
APPS = {"notepad":["notepad.exe"],"calculator":["calc.exe"],"paint":["mspaint.exe"],"file explorer":["explorer.exe"],"task manager":["taskmgr.exe"],"settings":["cmd","/c","start","ms-settings:"]}
SITES = {"youtube":"https://www.youtube.com","google":"https://www.google.com","gmail":"https://mail.google.com","chatgpt":"https://chatgpt.com","capcut":"https://www.capcut.com","canva":"https://www.canva.com"}
ALIASES={"यूट्यूब":"youtube","यूट्यूब खोलो":"youtube","youtube kholo":"youtube","youtube khol do":"youtube","google kholo":"google","गूगल खोलो":"google","जीमेल खोलो":"gmail","नोटपैड खोलो":"notepad","कैलकुलेटर खोलो":"calculator","paint kholo":"paint","downloads kholo":"downloads","डाउनलोड खोलो":"downloads","डेस्कटॉप खोलो":"desktop","documents kholo":"documents","दस्तावेज खोलो":"documents","समय बताओ":"time","waqt batao":"time","time batao":"time"}
def norm(s):
 q=re.sub(r"\s+"," ",s.strip().lower())
 q=re.sub(r"^(open|launch|start)\s+","",q)
 q=re.sub(r"\s+(kholo|khol do|open karo)$","",q)
 return q.strip()
def parse(raw):
 raw=raw.strip(); lower=raw.lower()
 if lower in ALIASES:
  value=ALIASES[lower]
  if value=="time": return ("time",None)
  if value in SITES: return ("site",value)
  if value in APPS: return ("app",value)
  if value in FOLDERS: return ("folder_open",value)
  return ("unknown",raw)
 q=norm(raw)
 if q in ("help","madad","commands","what can you do","tum kya kar sakte ho","मदद"): return ("help",None)
 if q in ("time","waqt batao","time batao","समय","समय बताओ"): return ("time",None)
 # Search phrases across English/Roman Urdu/Hindi.
 m=re.match(r"^(search|google|find|search karo|internet par dhoondo|dhoondo|खोजो|सर्च करो)\s+(.+)$",raw,re.I)
 if m: return ("search",m.group(2).strip().lower())
 m=re.match(r"^(create folder|make folder|folder banao|folder bana do|फ़ोल्डर बनाओ)\s+(.+)$",raw,re.I)
 if m: return ("folder",m.group(2).strip())
 if q in SITES: return ("site",q)
 if q in APPS: return ("app",q)
 if q in FOLDERS: return ("folder_open",q)
 return ("unknown",raw)
def act(raw):
 kind,value=parse(raw)
 if kind=="alias": kind,value=("time",None) if value=="time" else (("site",value) if value in SITES else ("app",value) if value in APPS else ("folder_open",value) if value in FOLDERS else ("unknown",value))
 if kind=="help":return {"ok":True,"message":"Try: YouTube kholo / यूट्यूब खोलो / Open YouTube; Notepad kholo; Calculator; Downloads; search AI tools; folder banao Test; waqt batao."}
 if kind=="time":return {"ok":True,"message":"PC time "+datetime.now().strftime("%I:%M %p")}
 if kind=="site":webbrowser.open(SITES[value]);return {"ok":True,"message":value.title()+" browser mein open kar diya."}
 if kind=="app":subprocess.Popen(APPS[value]);return {"ok":True,"message":value.title()+" open kar diya."}
 if kind=="folder_open":os.startfile(str(FOLDERS[value]));return {"ok":True,"message":value.title()+" folder open kar diya."}
 if kind=="search":webbrowser.open("https://www.google.com/search?q="+quote_plus(value));return {"ok":True,"message":"Search kar raha hoon: "+value}
 if kind=="folder":
  if not value or any(c in value for c in r'\\/:*?"<>|'):return {"ok":False,"message":"Folder ka naam valid nahi."}
  p=FOLDERS["desktop"]/value;p.mkdir(exist_ok=True);return {"ok":True,"message":"Desktop par folder bana diya: "+value}
 return {"ok":False,"message":"Command abhi supported nahi. 'help' try karo."}
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  p=urlparse(self.path).path
  if p=="/":
   b=(Path(__file__).parent/"index.html").read_bytes();self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
  elif p=="/health":self.reply({"ok":True,"app":"NEURIX","version":"0.3"})
  else:self.send_error(404)
 def do_POST(self):
  if urlparse(self.path).path!="/command":self.send_error(404);return
  try:
   n=int(self.headers.get("Content-Length","0"))
   if n<1 or n>4096:self.send_error(413);return
   data=json.loads(self.rfile.read(n).decode("utf-8"));result=act(str(data.get("command",""))[:500])
  except Exception as e:result={"ok":False,"message":"Action failed safely: "+str(e)}
  self.reply(result)
 def reply(self,obj):
  b=json.dumps(obj,ensure_ascii=False).encode("utf-8");self.send_response(200);self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Content-Length",str(len(b)));self.send_header("Cache-Control","no-store");self.end_headers();self.wfile.write(b)
 def log_message(self,*args):pass
if __name__=="__main__":
 print(f"NEURIX v0.3 running at http://{HOST}:{PORT}")
 HTTPServer((HOST,PORT),Handler).serve_forever()
