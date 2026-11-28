@echo off
REM ─────────────────────────────────────────────
REM  SNIGDHO FASHION — one-click push to GitHub
REM  Windows: double-click PUSH.cmd
REM ─────────────────────────────────────────────
setlocal
cd /d "%~dp0"

where git >nul 2>&1
if errorlevel 1 (
  echo.
  echo   Git is not installed. Get it from https://git-scm.com/downloads
  echo.
  pause
  exit /b 1
)

where bash >nul 2>&1
if not errorlevel 1 (
  bash PUSH.sh
  pause
  exit /b
)

echo.
echo  Running without bash — the same steps, one by one.
echo.

if not exist package.json (
  echo   Run this file from inside the SNIGDHO folder.
  pause
  exit /b 1
)

if not exist .git (
  git init -b main || git init
)

if not exist .gitignore (
  echo node_modules>.gitignore
  echo .next>>.gitignore
  echo .env.local>>.gitignore
  echo .env.production.local>>.gitignore
)

git add -A
git commit -m "SNIGDHO FASHION update" 2>nul
git branch -M main

git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin https://github.com/dev-marufbillah/snigdho.git
) else (
  git remote set-url origin https://github.com/dev-marufbillah/snigdho.git
)

echo.
echo  GitHub username + token (not password) will be asked.
echo  Token: GitHub - Settings - Developer settings - Personal access tokens - scope: repo
echo.
git push -u origin main

if errorlevel 1 (
  echo.
  echo   Push failed. See docs/PUSH_GUIDE.md
  pause
  exit /b 1
)

echo.
echo   PUSH DONE - tell the agent "push done" so it can deploy on Vercel.
pause
