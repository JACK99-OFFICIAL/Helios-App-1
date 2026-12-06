@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
set "ADB=%ANDROID_HOME%\platform-tools\adb.exe"
set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\platform-tools;%PATH%"

if not exist "%ADB%" (
  echo Android Debug Bridge was not found at:
  echo %ADB%
  echo Install Android SDK Platform Tools or correct ANDROID_HOME.
  pause
  exit /b 1
)

if not exist "%JAVA_HOME%\bin\java.exe" (
  echo Android Studio Java runtime was not found at:
  echo %JAVA_HOME%
  pause
  exit /b 1
)

call :ensurePort 3001
if errorlevel 1 goto serverError
call :ensurePort 5173
if errorlevel 1 goto serverError

set "DEVICE="
for /f "skip=1 tokens=1,2" %%A in ('"%ADB%" devices') do (
  if /I "%%B"=="device" set "DEVICE=%%A"
)

if not defined DEVICE (
  echo No authorized Android phone found.
  echo Connect the phone with USB debugging enabled and accept its USB prompt.
  "%ADB%" devices -l
  pause
  exit /b 1
)

echo Phone storage status:
"%ADB%" -s !DEVICE! shell df -h /data

echo Connecting to Android device !DEVICE! over USB...
"%ADB%" -s !DEVICE! reverse tcp:5173 tcp:5173
if errorlevel 1 goto adbError
"%ADB%" -s !DEVICE! reverse tcp:3001 tcp:3001
if errorlevel 1 goto adbError

echo Building and opening Helios Database live preview.
echo Keep the Vite and API server windows open while previewing.
call npx.cmd cap run android --url http://localhost:5173 --target !DEVICE!
if errorlevel 1 (
  echo.
  echo Could not install or launch the live preview.
  echo If Android reports insufficient storage, free space on the phone and click this file again.
  pause
  exit /b 1
)
exit /b 0

:ensurePort
powershell -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort %~1 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
if not errorlevel 1 exit /b 0

if "%~1"=="3001" (
  echo Starting the HELIOS API server on port 3001...
  start "HELIOS API Server" /D "%~dp0" cmd.exe /k "npm.cmd run dev:server"
) else (
  echo Starting the HELIOS Vite server on port 5173...
  start "HELIOS Vite Server" /D "%~dp0" cmd.exe /k "set VITE_API_BASE_URL=http://localhost:3001 ^&^& npm.cmd run dev:client"
)

set /a WAIT_COUNT=0
:waitForPort
timeout /t 1 /nobreak >nul
powershell -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort %~1 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
if errorlevel 1 (
  set /a WAIT_COUNT+=1
  if !WAIT_COUNT! lss 30 goto waitForPort
  echo Server on port %~1 did not start.
  exit /b 1
)
exit /b 0

:serverError
echo Could not start the local preview servers.
pause
exit /b 1

:adbError
echo USB forwarding failed. Reconnect the phone and allow USB debugging.
pause
exit /b 1
