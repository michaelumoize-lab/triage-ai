"""
Verify that frontend/prisma/schema.prisma and backend/prisma/schema.prisma
define the exact same models and enums (ignoring generator/datasource headers).

Usage:
    python backend/app/scripts/check_prisma_schema_sync.py
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
FRONTEND_SCHEMA = ROOT / "frontend" / "prisma" / "schema.prisma"
BACKEND_SCHEMA = ROOT / "backend" / "prisma" / "schema.prisma"


def extract_body(path: Path) -> str:
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    # Remove generator and datasource blocks
    text = re.sub(r"(?:generator|datasource)\s+\w+\s*\{[^}]*\}", "", text, flags=re.DOTALL)
    # Remove single-line comments and normalize blank lines
    lines = []
    for line in text.splitlines():
        stripped = re.sub(r"//.*$", "", line).strip()
        if stripped:
            lines.append(stripped)
    return "\n".join(lines)


def main() -> int:
    if not FRONTEND_SCHEMA.exists() or not BACKEND_SCHEMA.exists():
        print("ERROR: Could not locate both Prisma schema files.")
        return 1

    fe_body = extract_body(FRONTEND_SCHEMA)
    be_body = extract_body(BACKEND_SCHEMA)

    if fe_body != be_body:
        print("ERROR: Prisma schemas have drifted between frontend and backend!")
        fe_lines = fe_body.splitlines()
        be_lines = be_body.splitlines()
        for i in range(max(len(fe_lines), len(be_lines))):
            fl = fe_lines[i] if i < len(fe_lines) else "<EOF>"
            bl = be_lines[i] if i < len(be_lines) else "<EOF>"
            if fl != bl:
                print(f"First difference at normalized line {i + 1}:")
                print(f"  frontend: {fl}")
                print(f"  backend:  {bl}")
                break
        return 1

    print("✅ Prisma schemas are in sync between frontend and backend.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
