@echo off
REM Start the CDP Chrome for YiKua Border workbench WITH extension support.
REM Extensions must stay enabled so 1688 / store helper extensions can be
REM installed and used. Do NOT add --disable-extensions here.
setlocal
set "CHROME=C:/Program Files\Google\Chrome\Application\chrome.exe"
set "PROFILE=F:/yikuaborder-deploy/.chrome-profile"
netstat -ano ^| findstr ":9223 " ^| findstr LISTENING >nul
if not errorlevel 1 (
  echo [skip] port 9223 already LISTENING - Chrome already running.
  goto :end
)
echo launching Chrome with CDP 9223 (extensions ENABLED) ...
start "" "%CHROME%" --remote-debugging-port=9223 --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check --start-maximized --disable-gpu --disable-background-networking --disable-features=Translate,BackForwardCache,OptimizationHints --disable-background-timer-throttling --no-sandbox --disable-dev-shm-usage --disable-infobars https://chromewebstore.google.com/detail/kphldkppgfpjadpabfkghmjbhpcmgpdg
:end
endlocal
