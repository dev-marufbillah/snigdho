@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title SNIGDHO FASHION - push to GitHub
color 0F

echo ==================================================
echo    SNIGDHO FASHION   -^>   GitHub
echo ==================================================
echo.

REM ---------- 0. git installed? ----------
where git >nul 2>&1
if errorlevel 1 goto nogit

REM ---------- 1. right folder? ----------
if not exist package.json goto wrongfolder
if not exist "src\app" goto wrongfolder
echo   [ok] folder: %CD%

REM ---------- 2. repository ----------
if exist ".git" goto hasgit
git init -b main >nul 2>&1
if errorlevel 1 git init >nul 2>&1
if not exist ".git" goto noinit
echo   [ok] git repository created
goto identity
:hasgit
echo   [ok] git repository already present

REM ---------- 3. author identity ----------
:identity
git config user.email >nul 2>&1
if errorlevel 1 git config user.email "dev.marufbillah@gmail.com"
git config user.name >nul 2>&1
if errorlevel 1 git config user.name "Maruf Billah"
for /f "delims=" %%n in ('git config user.name') do echo   [ok] author: %%n

REM ---------- 4. never commit secrets ----------
if not exist ".gitignore" (
  >  ".gitignore" echo node_modules
  >> ".gitignore" echo .next
  >> ".gitignore" echo .env.local
  >> ".gitignore" echo .env.production.local
  >> ".gitignore" echo *.tsbuildinfo
  echo   [ok] .gitignore created
)
findstr /C:".env.local" ".gitignore" >nul 2>&1
if errorlevel 1 echo .env.local>>".gitignore"
findstr /C:".env.production.local" ".gitignore" >nul 2>&1
if errorlevel 1 echo .env.production.local>>".gitignore"
findstr /C:"node_modules" ".gitignore" >nul 2>&1
if errorlevel 1 echo node_modules>>".gitignore"
echo   [ok] .env files excluded (no secrets uploaded)

REM ---------- 5. commit ----------
git add -A
git commit -m "SNIGDHO FASHION update" >nul 2>&1
if errorlevel 1 (
  echo   [ok] nothing new to commit
) else (
  echo   [ok] committed
)
git branch -M main >nul 2>&1

REM ---------- 6. remote ----------
set "REMOTE=https://github.com/dev-marufbillah/snigdho.git"
echo.
set /p "INPUT=GitHub repo URL [Enter = %REMOTE%]: "
if not "%INPUT%"=="" set "REMOTE=%INPUT%"
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin "%REMOTE%"
) else (
  git remote set-url origin "%REMOTE%"
)
echo   [ok] remote: %REMOTE%

REM ---------- 7. push ----------
echo.
echo --------------------------------------------------
echo  GitHub username + TOKEN will be asked now.
echo  (GitHub does not accept passwords for push.)
echo.
echo  If you do not have a token, 40 seconds:
echo    github.com - Settings - Developer settings
echo    - Personal access tokens - Tokens (classic)
echo    - Generate new token - tick "repo" - Generate
echo    - copy it, and paste it as the PASSWORD below
echo --------------------------------------------------
echo.
git push -u origin main
if errorlevel 1 goto pushfail

echo.
echo ==================================================
echo    PUSH DONE
echo ==================================================
echo   1) open https://github.com/dev-marufbillah/snigdho
echo   2) tell the agent:  push done   (so it can deploy on Vercel)
echo.
pause
exit /b 0

:nogit
echo.
echo   Git is not installed on this PC.
echo   Install it from https://git-scm.com/download/win
echo   (accept all default options), then double-click PUSH.cmd again.
echo.
pause
exit /b 1

:wrongfolder
echo.
echo   This is not the project folder.
echo   Extract SNIGDHO.zip first, then open the SNIGDHO folder
echo   and double-click PUSH.cmd inside it.
echo.
pause
exit /b 1

:noinit
echo.
echo   Could not create the git repository here.
echo   Try extracting the ZIP to your Desktop or Documents
echo   (avoid OneDrive / Program Files) and run PUSH.cmd again.
echo.
pause
exit /b 1

:pushfail
echo.
echo   Push failed. Common causes:
echo     Authentication failed  -^> use a TOKEN, not your password (scope: repo)
echo     Repository not found   -^> wrong URL, or the token has no access to it
echo     non-fast-forward       -^> run:  git push --force -u origin main
echo.
pause
exit /b 1
