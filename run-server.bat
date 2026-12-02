@echo off
cd /d "%~dp0"
set "PORT=%~1"
if "%PORT%"=="" set "PORT=3000"
echo Starting Shree Karthik Science of Astrology - Java Server...
"C:\Program Files\Java\jdk-24\bin\javac.exe" -encoding UTF-8 -d bin src\AstrologyServer.java
if %ERRORLEVEL% EQU 0 (
    echo Compilation successful. Launching on http://localhost:%PORT% ...
    "C:\Program Files\Java\jdk-24\bin\java.exe" -cp bin AstrologyServer %PORT%
) else (
    echo Compilation failed!
    pause
)
