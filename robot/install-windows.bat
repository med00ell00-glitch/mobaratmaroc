@echo off
chcp 65001 >nul
title Mobaratmaroc Robot
cd /d "%~dp0"
echo.
echo ===========================================
echo    Robot dyal Mobaratmaroc - installation
echo ===========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js ma kaynch f had l-PC.
  echo     Ghadi nfta7 lik site dyalo: telecharger "LTS", installer, w 3awed 7el had l-fichier.
  start https://nodejs.org/
  pause
  exit /b 1
)

set "SITE="
set /p SITE=Rabt dyal site dyalk (Entree = https://wadifaty-alpha.vercel.app): 
if "%SITE%"=="" set "SITE=https://wadifaty-alpha.vercel.app"

node robot.js --setup "%SITE%" > setup.txt
if errorlevel 1 (
  type setup.txt
  pause
  exit /b 1
)
for /f "tokens=3" %%k in ('findstr /c:"IMPORT_ROBOT_KEY" setup.txt') do set "KEY=%%k"
del setup.txt
echo %KEY%| clip

echo.
echo -------------------------------------------
echo  L-cle dyal robot (tnskhat, dir ghir Ctrl+V):
echo.
echo     %KEY%
echo.
echo  Dkhol l Vercel ^> Settings ^> Environment Variables w zid:
echo     IMPORT_ROBOT_KEY = had l-cle
echo     GEMINI_API_KEY   = l-cle dyal Gemini
echo  Mn b3d: Deployments ^> Redeploy.
echo -------------------------------------------
echo.
echo Mlli tsali f Vercel, brek 3la ay touche...
pause >nul

schtasks /Create /F /TN "Mobaratmaroc Robot" /SC HOURLY /MO 2 /TR "wscript.exe \"%~dp0run-hidden.vbs\"" >nul
if errorlevel 1 (
  echo [!] Ma 9dertch nzid l-mo3amala f Task Scheduler.
  pause
  exit /b 1
)
echo [OK] Robot ghadi ykhdem kol 2 swaye3 (ghir mlli ykoun l-PC cha3el).
echo.
echo Daba ghadi njerbo: robot ghadi yzid concours wa7d...
echo.
node robot.js --test
echo.
echo Sala. Chouf l-admin dyal site. Ila kan chi mochkil, sift lina robot.log
pause
