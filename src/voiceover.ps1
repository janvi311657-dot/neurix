param([Parameter(Mandatory=$true)][string]$Text,[Parameter(Mandatory=$true)][string]$OutputPath,[string]$VoiceName='Microsoft Zira Desktop')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$available=$s.GetInstalledVoices() | ForEach-Object {$_.VoiceInfo.Name}
if($available -notcontains $VoiceName){throw "Voice not installed: $VoiceName"}
$s.SelectVoice($VoiceName)
$s.Rate=-3
$s.Volume=100
$s.SetOutputToWaveFile($OutputPath)
$s.Speak($Text)
$s.SetOutputToNull()
$s.Dispose()
if(!(Test-Path $OutputPath) -or (Get-Item $OutputPath).Length -lt 1000){throw 'Voiceover audio was not created.'}
Write-Output "Voiceover created: $OutputPath"

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]