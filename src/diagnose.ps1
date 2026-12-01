[Reading 16 lines from start (total: 16 lines, 0 remaining)]

$ErrorActionPreference='SilentlyContinue'
$os=Get-CimInstance Win32_OperatingSystem
$cpu=Get-CimInstance Win32_Processor | Select-Object -First 1
$cs=Get-CimInstance Win32_ComputerSystem
$gpu=Get-CimInstance Win32_VideoController | Select-Object -First 1
"PC=$env:COMPUTERNAME"
"WINDOWS=$($os.Caption) $($os.Version)"
"CPU=$($cpu.Name)"
"RAM_GB=$([math]::Round($cs.TotalPhysicalMemory/1GB,1))"
"GPU=$($gpu.Name)"
"PYTHON=$(py --version 2>&1)"
"CHROME=$([bool](Get-Command chrome.exe -ErrorAction SilentlyContinue))"
"FFMPEG=$([bool](Get-Command ffmpeg.exe -ErrorAction SilentlyContinue))"
"OLLAMA=$([bool](Get-Command ollama.exe -ErrorAction SilentlyContinue))"
"PY_MODULES="
py -c "import importlib.util; print(','.join(x for x in ['tkinter','speech_recognition','vosk','pyttsx3','pyaudio','selenium','playwright','pyautogui'] if importlib.util.find_spec(x)))" 2>&1

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]