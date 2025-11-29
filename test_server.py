"""Quick test script to verify server starts and responds."""
import time
import urllib.request
import json

print("Testing server startup...")
print("=" * 50)

# Wait a bit for server to start
print("Waiting 3 seconds for server to start...")
time.sleep(3)

try:
    # Test health endpoint
    print("\nTesting /api/health endpoint...")
    with urllib.request.urlopen('http://localhost:8000/api/health', timeout=5) as response:
        data = json.loads(response.read().decode())
        print("✓ Health endpoint responded!")
        print(f"  Status: {data.get('status')}")
        print(f"  Ready: {data.get('ready')}")
        print(f"  Matcher initialized: {data.get('matcher_initialized')}")
        print(f"  Data loaded: {data.get('data_loaded')}")
        print(f"  Problems loaded: {data.get('problems_loaded')}")
        print("\n✓ Server is working!")
except urllib.error.URLError as e:
    print(f"✗ Error: Server not responding - {e}")
    print("\nMake sure the server is running:")
    print("  python start_backend.bat")
except Exception as e:
    print(f"✗ Error: {e}")

