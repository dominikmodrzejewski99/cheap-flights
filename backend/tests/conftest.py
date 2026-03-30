import sys
from pathlib import Path

# Add backend to path so `app` package is importable
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
