#!/bin/bash

# Web Security Patterns - Project Setup Script
# This script initializes the full-stack project with all security patterns

echo "🔒 Web Security Patterns - Setup Script"
echo "======================================"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js
echo -e "${BLUE}Checking prerequisites...${NC}"
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 16+"
    exit 1
fi
echo -e "${GREEN}✅ Node.js $(node --version)${NC}"

if ! command -v npm &> /dev/null; then
    echo "❌ npm not found"
    exit 1
fi
echo -e "${GREEN}✅ npm $(npm --version)${NC}"
echo ""

# Backend Setup
echo -e "${BLUE}Setting up Backend...${NC}"
cd backend || exit
echo "Installing dependencies..."
npm install

if [ ! -f .env ]; then
    echo "Creating .env from template..."
    cp .env.example .env
    echo -e "${YELLOW}⚠️  Please update backend/.env with your configuration${NC}"
fi

echo -e "${GREEN}✅ Backend setup complete${NC}"
cd ..
echo ""

# Frontend Setup
echo -e "${BLUE}Setting up Frontend...${NC}"
cd frontend || exit
echo "Installing dependencies..."
npm install

if [ ! -f .env.local ]; then
    echo "Creating .env.local..."
    echo "REACT_APP_API_URL=http://localhost:3001/api" > .env.local
fi

echo -e "${GREEN}✅ Frontend setup complete${NC}"
cd ..
echo ""

# Project Structure
echo -e "${BLUE}Project Structure:${NC}"
echo ""
tree -L 2 -I 'node_modules' --charset ascii 2>/dev/null || find . -maxdepth 2 -type d ! -name 'node_modules' -print | sort
echo ""

# Summary
echo -e "${GREEN}====================================${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}====================================${NC}"
echo ""
echo "📚 Documentation:"
echo "  - Main README: ./README.md"
echo "  - Getting Started: ./docs/GETTING-STARTED.md"
echo "  - Security Guide: ./docs/SECURITY.md"
echo "  - Patterns:"
echo "    - Authentication: ./docs/patterns/authentication.md"
echo "    - CSRF Protection: ./docs/patterns/csrf-protection.md"
echo "    - Input Validation: ./docs/patterns/input-validation.md"
echo "    - XSS Prevention: ./docs/patterns/xss-prevention.md"
echo "    - Rate Limiting: ./docs/patterns/rate-limiting.md"
echo ""
echo "🚀 Quick Start:"
echo ""
echo "1. Backend:"
echo "   cd backend"
echo "   npm run dev"
echo "   (runs on http://localhost:3001)"
echo ""
echo "2. Frontend (new terminal):"
echo "   cd frontend"
echo "   npm start"
echo "   (runs on http://localhost:3000)"
echo ""
echo "3. Open browser:"
echo "   http://localhost:3000"
echo ""
echo -e "${YELLOW}⚠️  Remember to:${NC}"
echo "  - Update backend/.env (JWT_SECRET must be 32+ chars)"
echo "  - Setup MongoDB if using database features"
echo "  - Review security documentation"
echo "  - Run security tests before production"
echo ""
echo -e "${YELLOW}Security Checklist:${NC}"
echo "  - [ ] Change JWT_SECRET to secure random string"
echo "  - [ ] Change SESSION_SECRET to secure random string"
echo "  - [ ] Setup HTTPS in production"
echo "  - [ ] Configure CORS_ORIGIN for your domain"
echo "  - [ ] Setup MongoDB with authentication"
echo "  - [ ] Run 'npm audit' to check dependencies"
echo "  - [ ] Review .env.example for all options"
echo ""
echo "Happy Secure Coding! 🔒"
echo ""
