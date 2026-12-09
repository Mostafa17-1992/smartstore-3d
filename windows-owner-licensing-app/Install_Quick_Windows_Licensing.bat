@echo off
title Install SmartStore Licensing (Owner Only)
echo Creating Desktop Shortcut for SmartStore Licensing Portal...
set "URL=https://Mostafa17-1992.github.io/smartstore-3d/web-github-pages/licensing.html"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('$env:USERPROFILE\Desktop\SmartStore Licensing.lnk'); $s.TargetPath = 'msedge.exe'; $s.Arguments = '--app=' + '%URL%'; $s.Save()"
echo Done! Shortcut created on Desktop.
pause
