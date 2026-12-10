[Reading 3 lines from start (total: 3 lines, 0 remaining)]

Add-Type -AssemblyName System.Speech
$e=New-Object System.Speech.Recognition.SpeechRecognitionEngine
$e.Recognizers | ForEach-Object { "RECOGNIZER=$($_.Name)|$($_.Culture.Name)" }

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]