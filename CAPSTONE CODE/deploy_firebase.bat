@echo off
echo ======================================================================
echo MediQueue Pro - Firebase Deployment Assistant
echo ======================================================================
echo.

cd /d "%~dp0"

echo [1/3] Checking Firebase CLI...
where firebase >nul 2>nul
if %errorlevel% neq 0 (
    echo Firebase CLI is not installed globally.
    echo Installing firebase-tools via npm...
    call npm install -g firebase-tools
    if %errorlevel% neq 0 (
        echo.
        echo [ERROR] Failed to install Firebase CLI automatically.
        echo Please run: npm install -g firebase-tools in your terminal.
        pause
        exit /b 1
    )
)

echo [2/3] Building production frontend with Vite...
cd frontend
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build failed!
    pause
    exit /b 1
)
cd ..

echo.
echo [3/3] Deploying to Firebase Hosting...
echo (If you are not logged in, Firebase will open a browser to authenticate)
call firebase deploy --only hosting

echo.
echo ======================================================================
echo Deployment process finished!
echo ======================================================================
pause
