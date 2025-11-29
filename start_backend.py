"""Script to start the backend server."""

import subprocess
import sys
import os

# Change to project root directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

print("Starting LeetCode AI Assistant Backend...")
print("=" * 50)
print("Server will start on http://localhost:8000")
print("Press Ctrl+C to stop the server")
print("=" * 50)
print()

try:
    subprocess.run(
        [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"],
        check=True
    )
except KeyboardInterrupt:
    print("\n\nServer stopped.")
except Exception as e:
    print(f"\nError starting server: {e}")
    print("\nMake sure you have installed dependencies:")
    print("  pip install -r requirements.txt")
    sys.exit(1)

