[Reading 117 lines from start (total: 117 lines, 0 remaining)]

import os
import subprocess
import webbrowser
import tkinter as tk
from tkinter import scrolledtext, messagebox
from pathlib import Path

APP_NAME = "Aixora Personal AI"
DOWNLOADS = Path.home() / "Downloads"
DESKTOP = Path.home() / "Desktop"

def log(message):
    chat.configure(state="normal")
    chat.insert("end", f"{message}\n")
    chat.see("end")
    chat.configure(state="disabled")

def run_command(raw):
    command = raw.strip()
    low = command.lower()
    if not command:
        return
    log(f"You: {command}")

    try:
        if low in ("help", "madad", "commands"):
            answer = ("Available commands:\n"
                      "• open notepad\n• open calculator\n• open chrome\n"
                      "• open youtube\n• open google\n• open downloads\n"
                      "• open desktop\n• create folder <name>\n"
                      "• search <words>\n• time\n• help")
        elif low in ("open notepad", "notepad kholo"):
            subprocess.Popen(["notepad.exe"]); answer = "Notepad khol diya."
        elif low in ("open calculator", "calculator kholo"):
            subprocess.Popen(["calc.exe"]); answer = "Calculator khol diya."
        elif low in ("open chrome", "chrome kholo"):
            candidates = [
                os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
                os.path.expandvars(r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
                os.path.expandvars(r"%LocalAppData%\Google\Chrome\Application\chrome.exe")]
            exe = next((p for p in candidates if os.path.exists(p)), None)
            if exe: subprocess.Popen([exe])
            else: webbrowser.open("https://www.google.com")
            answer = "Chrome/browser open karne ki koshish ki."
        elif low in ("open youtube", "youtube kholo"):
            webbrowser.open("https://www.youtube.com"); answer = "YouTube khol diya."
        elif low in ("open google", "google kholo"):
            webbrowser.open("https://www.google.com"); answer = "Google khol diya."
        elif low in ("open downloads", "downloads kholo"):
            os.startfile(str(DOWNLOADS)); answer = "Downloads folder khol diya."
        elif low in ("open desktop", "desktop kholo"):
            os.startfile(str(DESKTOP)); answer = "Desktop folder khol diya."
        elif low.startswith("create folder "):
            name = command[14:].strip()
            if not name or any(x in name for x in r'\/:*?"<>|'):
                answer = "Folder name valid nahi. Simple naam likho."
            else:
                target = DESKTOP / name
                target.mkdir(exist_ok=True)
                answer = f"Desktop par '{name}' folder bana diya."
        elif low.startswith("search "):
            query = command[7:].strip()
            if query:
                webbrowser.open("https://www.google.com/search?q=" + web_quote(query))
                answer = "Google par search khol di."
            else: answer = "Search ke words likho."
        elif low == "time":
            from datetime import datetime
            answer = "PC time: " + datetime.now().strftime("%I:%M %p")
        else:
            answer = "Ye command abhi supported nahi. 'help' likho."
    except Exception as exc:
        answer = f"Command mein masla aya: {exc}"
    log(f"Aixora: {answer}\n")

def web_quote(text):
    from urllib.parse import quote_plus
    return quote_plus(text)

def submit(event=None):
    value = entry.get()
    entry.delete(0, "end")
    run_command(value)

root = tk.Tk()
root.title(APP_NAME)
root.geometry("720x540")
root.minsize(600, 450)
root.configure(bg="#101827")

header = tk.Frame(root, bg="#17243a", padx=18, pady=15)
header.pack(fill="x")
tk.Label(header, text="AIXORA", font=("Segoe UI", 22, "bold"),
         fg="#8be9d5", bg="#17243a").pack(anchor="w")
tk.Label(header, text="Personal PC Assistant  •  Local starter edition",
         font=("Segoe UI", 10), fg="#d5deeb", bg="#17243a").pack(anchor="w")

chat = scrolledtext.ScrolledText(root, wrap="word", font=("Segoe UI", 11),
    bg="#0c1422", fg="#e8eef8", insertbackground="white",
    relief="flat", padx=14, pady=12)
chat.pack(fill="both", expand=True, padx=14, pady=14)
chat.configure(state="disabled")

bottom = tk.Frame(root, bg="#101827", padx=14, pady=10)
bottom.pack(fill="x")
entry = tk.Entry(bottom, font=("Segoe UI", 12), bg="#1c2a40",
                 fg="white", insertbackground="white", relief="flat")
entry.pack(side="left", fill="x", expand=True, ipady=10, padx=(0, 8))
entry.bind("<Return>", submit)
tk.Button(bottom, text="Run", command=submit, bg="#38bfa5",
          fg="#07131b", font=("Segoe UI", 10, "bold"),
          relief="flat", padx=20, pady=9).pack(side="right")

log("Aixora ready. Roman Urdu ya English mein command type karo.")
log("Try: open youtube  |  open notepad  |  create folder My Work  |  help\n")
entry.focus_set()
root.mainloop()

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]