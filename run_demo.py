#!/usr/bin/env python3
"""One-command launcher for the CatCat Phase 2 Demo server."""

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.app.server import run_server  # noqa: E402


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Launch CatCat Evidence-Based Demo Server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=18888)
    args = parser.parse_args()
    run_server(host=args.host, port=args.port)
