@echo off
REM Web Security Patterns - Project Setup Script for Windows
REM This script initializes the full-stack project with all security patterns

setlocal enabledelayedexpansion

echo.
echo 0x1b[32m 0x1b[1m=============================================== 0x1b[0m
echo 0x1b[32mWeb Security Patterns - Windows Setup Script 0x1b[0m
echo 0x1b[32m 0x1b[1m=============================================== 0x1b[0m
echo.

REM Check Node.js
echo Checking prerequisites...
node --version >nul 2>&1
if errorlevel 1 (
    echo 0x1b[31m❌ Node.js not found. Please install Node.js 16+ 0x1b[0m
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo 0x1b[32m✅ Node.js %NODE_VERSION% 0x1b[0m

npm --version >nul 2>&1
if errorlevel 1 (
    echo 0x1b[31m❌ npm not found 0x1b[0m
    exit /b 1
)
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo 0x1b[32m✅ npm %NPM_VERSION% 0x1b[0m
echo.

REM Backend Setup
echo 0x1b[34mSetting up Backend... 0x1b[0m
cd backend
echo Installing dependencies...
call npm install

if not exist .env (
    echo Creating .env from template...
    copy .env.example .env
    echo 0x1b[33m⚠️  Please update backend\.env with your configuration 0x1b[0m
)

echo 0x1b[32m✅ Backend setup complete 0x1b[0m
cd ..
echo.

REM Frontend Setup
echo 0x1b[34mSetting up Frontend... 0x1b[0m
cd frontend
echo Installing dependencies...
call npm install

if not exist .env.local (
    echo Creating .env.local...
    (
        echo REACT_APP_API_URL=http://localhost:3001/api
    ) > .env.local
)

echo 0x1b[32m✅ Frontend setup complete 0x1b[0m
cd ..
echo.

REM Summary
echo 0x1b[32m============================================== 0x1b[0m
echo 0x1b[32m✅ Setup Complete! 0x1b[0m
echo 0x1b[32m============================================== 0x1b[0m
echo.

echo 📚 Documentation:
echo   - Main README: README.md
echo   - Getting Started: docs\GETTING-STARTED.md
echo   - Security Guide: docs\SECURITY.md
echo   - Patterns:
echo     - Authentication: docs\patterns\authentication.md
echo     - CSRF Protection: docs\patterns\csrf-protection.md
echo     - Input Validation: docs\patterns\input-validation.md
echo     - XSS Prevention: docs\patterns\xss-prevention.md
echo     - Rate Limiting: docs\patterns\rate-limiting.md
echo.

echo 🚀 Quick Start:
echo.
echo 1. Backend (in PowerShell or CMD):
echo    cd backend
echo    npm run dev
echo    (runs on http://localhost:3001)
echo.
echo 2. Frontend (new terminal):
echo    cd frontend
echo    npm start
echo    (runs on http://localhost:3000)
echo.
echo 3. Open browser:
echo    http://localhost:3000
echo.

echo 0x1b[33m⚠️  Remember to: 0x1b[0m
echo   - Update backend\.env ^(JWT_SECRET must be 32+ chars^)
echo   - Setup MongoDB if using database features
echo   - Review security documentation
echo   - Run security tests before production
echo.

echo 0x1b[33m🔒 Security Checklist: 0x1b[0m
echo   - [ ] Change JWT_SECRET to secure random string
echo   - [ ] Change SESSION_SECRET to secure random string
echo   - [ ] Setup HTTPS in production
echo   - [ ] Configure CORS_ORIGIN for your domain
echo   - [ ] Setup MongoDB with authentication
echo   - [ ] Run 'npm audit' to check dependencies
echo   - [ ] Review .env.example for all options
echo.

echo Happy Secure Coding! 0x1b[32m🔒 0x1b[0m
echo.

endlocal
