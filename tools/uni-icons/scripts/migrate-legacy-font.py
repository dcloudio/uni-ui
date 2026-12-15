#!/usr/bin/env python3
"""One-time migration from the legacy uni-icons TTF to repository SVG sources."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.misc.transform import Transform


ROOT = Path(__file__).resolve().parents[3]
TOOLS_DIR = ROOT / "tools" / "uni-icons"
COMPONENT_DIR = ROOT / "uni_modules" / "uni-icons-x" / "components" / "uni-icons"
FONT_PATH = ROOT / "uni_modules" / "uni-icons-x" / "static" / "uniicons.ttf"
COMPONENT_PATH = COMPONENT_DIR / "uni-icons.uvue"
SVG_DIR = TOOLS_DIR / "svg"
MANIFEST_PATH = TOOLS_DIR / "manifest.json"
BASELINE_PATH = TOOLS_DIR / "compatibility-baseline.json"

CSS_MAPPING_RE = re.compile(
    r"\.uni-icon-([a-z0-9-]+)::before\s*\{\s*content:\s*[\"']\\([0-9a-fA-F]+)[\"'];\s*\}",
    re.MULTILINE,
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=True, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--force",
        action="store_true",
        help="overwrite an existing migration source tree",
    )
    args = parser.parse_args()

    if (MANIFEST_PATH.exists() or SVG_DIR.exists()) and not args.force:
        raise SystemExit("Migration sources already exist. Pass --force to overwrite them.")

    font = TTFont(FONT_PATH)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    head = font["head"]
    hhea = font["hhea"]
    component_source = COMPONENT_PATH.read_text(encoding="utf-8")
    css_mappings = {
        name: int(codepoint, 16)
        for name, codepoint in CSS_MAPPING_RE.findall(component_source)
    }

    if not css_mappings:
        raise SystemExit("No legacy CSS icon mappings were found.")

    SVG_DIR.mkdir(parents=True, exist_ok=True)
    glyphs = []
    codepoint_to_glyph_name = {}

    for codepoint, glyph_name in sorted(cmap.items()):
        width, _ = font["hmtx"][glyph_name]
        pen = SVGPathPen(glyph_set)
        transform_pen = TransformPen(
            pen,
            Transform(1, 0, 0, -1, 0, hhea.ascent),
        )
        glyph_set[glyph_name].draw(transform_pen)
        path_data = pen.getCommands()
        if not path_data:
            raise SystemExit(f"Glyph {glyph_name} (U+{codepoint:04X}) has no outline.")

        filename = f"{glyph_name}.svg"
        svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '
            f'{head.unitsPerEm} {head.unitsPerEm}">\n'
            f'  <path d="{path_data}"/>\n'
            "</svg>\n"
        )
        (SVG_DIR / filename).write_text(svg, encoding="utf-8")
        aliases = sorted(
            name
            for name, mapped_codepoint in css_mappings.items()
            if mapped_codepoint == codepoint and name != glyph_name
        )
        glyphs.append(
            {
                "name": glyph_name,
                "codepoint": f"{codepoint:04X}",
                "file": filename,
                "advanceWidth": width,
                "aliases": aliases,
            }
        )
        codepoint_to_glyph_name[codepoint] = glyph_name

    reserved_mappings = [
        {"name": name, "codepoint": f"{codepoint:04X}"}
        for name, codepoint in sorted(css_mappings.items())
        if codepoint not in codepoint_to_glyph_name
    ]

    manifest = {
        "schemaVersion": 1,
        "font": {
            "family": "UniIconsFontFamily",
            "fileName": "uniicons",
            "unitsPerEm": head.unitsPerEm,
            "ascent": hhea.ascent,
            "descent": hhea.descent,
            "lineGap": hhea.lineGap,
            "defaultAdvanceWidth": head.unitsPerEm,
        },
        "allocation": {"nextCodepoint": "E81C"},
        "glyphs": glyphs,
        "reservedMappings": reserved_mappings,
    }
    write_json(MANIFEST_PATH, manifest)

    baseline_mappings = {
        name: f"{codepoint:04X}"
        for name, codepoint in sorted(css_mappings.items())
    }
    baseline = {
        "schemaVersion": 1,
        "policy": "Public names and codepoints are immutable. Existing glyph codepoints cannot be removed or reused.",
        "legacyFontSha256": sha256(FONT_PATH),
        "mappings": baseline_mappings,
        "glyphCodepoints": [f"{codepoint:04X}" for codepoint in sorted(cmap)],
        "retiredCodepoints": [],
    }
    write_json(BASELINE_PATH, baseline)

    print(
        f"Migrated {len(glyphs)} glyphs and {len(css_mappings)} public mappings "
        f"({len(reserved_mappings)} reserved mapping)."
    )


if __name__ == "__main__":
    main()
