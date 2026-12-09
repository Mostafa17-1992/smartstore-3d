@echo off
title Install SmartStore Updates (Owner Only)
echo Creating Desktop Shortcut for SmartStore Updates Portal...
set "URL=https://Mostafa17-1992.github.io/smartstore-3d/web-github-pages/updates.html"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('$env:USERPROFILE\Desktop\SmartStore Updates.lnk'); $s.TargetPath = 'msedge.exe'; $s.Arguments = '--app=' + '%URL%'; $s.Save()"
echo Done! Shortcut created on Desktop.
pause
