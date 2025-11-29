"""Simple script to test health endpoint with timeout."""
import requests
import sys

try:
    print("Testing health endpoint with 5 second timeout...")
    response = requests.get('http://localhost:8000/api/health', timeout=5)
    print(f"✓ Success! Status: {response.status_code}")
    print(f"Response: {response.json()}")
    sys.exit(0)
except requests.exceptions.Timeout:
    print("✗ Timeout! Server is not responding within 5 seconds.")
    sys.exit(1)
except requests.exceptions.ConnectionError:
    print("✗ Connection Error! Server is not running or not accessible.")
    print("Make sure server is running: python start_backend.bat")
    sys.exit(1)
except Exception as e:
    print(f"✗ Error: {e}")
    sys.exit(1)

