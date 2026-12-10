$gpu=Get-CimInstance Win32_VideoController | Select-Object -First 1
$disk=Get-PSDrive C
"GPU_NAME=$($gpu.Name)"
"GPU_ADAPTER_RAM_BYTES=$($gpu.AdapterRAM)"
"GPU_DRIVER=$($gpu.DriverVersion)"
"FREE_C_GB=$([math]::Round($disk.Free/1GB,1))"
"FFMPEG_PATH=$((Get-Command ffmpeg.exe -ErrorAction SilentlyContinue).Source)"
"NODE_VERSION=$((node --version 2>$null) -join '')"

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]