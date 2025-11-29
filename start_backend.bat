@echo off
echo ================================================
echo Starting LeetCode AI Assistant Backend Server
echo ================================================
echo.
echo Server will start on http://localhost:8000
echo Press Ctrl+C to stop the server
echo.
echo ================================================
echo.

python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload

pause

