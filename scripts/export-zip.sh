#!/usr/bin/env bash
set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUTPUT_ZIP="$PROJECT_DIR/healthcare-appointment-manager.zip"

echo "📦 Packaging complete source code into $OUTPUT_ZIP..."

cd "$PROJECT_DIR"
rm -f "$OUTPUT_ZIP"

zip -r "$OUTPUT_ZIP" . \
  -x "node_modules/*" \
  -x ".next/*" \
  -x ".git/*" \
  -x "*.db" \
  -x "*.db-journal" \
  -x "healthcare-appointment-manager.zip"

echo "✅ Successfully generated: $OUTPUT_ZIP"
ls -lh "$OUTPUT_ZIP"
