@echo off
echo Starting Shree Karthik Science of Astrology - Java Server...
"C:\Program Files\Java\jdk-24\bin\javac.exe" -encoding UTF-8 -d bin src\AstrologyServer.java
if %ERRORLEVEL% EQU 0 (
    echo Compilation successful. Launching on http://localhost:3000 ...
    "C:\Program Files\Java\jdk-24\bin\java.exe" -cp bin AstrologyServer 3000
) else (
    echo Compilation failed!
    pause
)
