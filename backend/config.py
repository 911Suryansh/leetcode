"""Configuration settings for the LeetCode AI Assistant backend."""

import os
from pathlib import Path

# Default similarity threshold (0.2 = 20%)
DEFAULT_SIMILARITY_THRESHOLD = 0.2

# API settings
API_HOST = os.getenv("API_HOST", "0.0.0.0")
API_PORT = int(os.getenv("API_PORT", "8000"))

# CORS origins - allow all for development
CORS_ORIGINS = ["*"]

# Data file path
BASE_DIR = Path(__file__).parent.parent
DATA_DIR = BASE_DIR / "data"
CSV_FILE_PATH = DATA_DIR / "leetcode_problems.csv"

