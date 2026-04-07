from __future__ import annotations

import html
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, Preformatted, SimpleDocTemplate, Spacer


ROOT = Path(__file__).resolve().parents[1]
INPUT_MD = ROOT / "INTERVIEW_SOLUTION.md"
OUTPUT_PDF = ROOT / "output" / "pdf" / "interview-solution.pdf"


def build_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="BodyCN",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=10.5,
            leading=16,
            textColor=colors.HexColor("#102033"),
            spaceAfter=7,
            alignment=TA_LEFT,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TitleCN",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=24,
            leading=30,
            textColor=colors.HexColor("#0F2747"),
            spaceAfter=10,
        )
    )
    styles.add(
        ParagraphStyle(
            name="H2CN",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=22,
            textColor=colors.HexColor("#123C72"),
            spaceBefore=8,
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            name="H3CN",
            parent=styles["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=12.5,
            leading=18,
            textColor=colors.HexColor("#1A4E89"),
            spaceBefore=6,
            spaceAfter=4,
        )
    )
    styles.add(
        ParagraphStyle(
            name="MetaCN",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=14,
            textColor=colors.HexColor("#5A6B7C"),
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            name="BulletCN",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=10.3,
            leading=15,
            leftIndent=12,
            firstLineIndent=-8,
            bulletIndent=0,
            textColor=colors.HexColor("#102033"),
            spaceAfter=4,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableCN",
            parent=styles["BodyText"],
            fontName="Courier",
            fontSize=8.2,
            leading=11,
            textColor=colors.HexColor("#213547"),
            backColor=colors.HexColor("#F3F7FB"),
            borderPadding=8,
            borderColor=colors.HexColor("#D4E1F0"),
            borderWidth=0.6,
            borderRadius=8,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="QuoteCN",
            parent=styles["BodyText"],
            fontName="Helvetica-Oblique",
            fontSize=10.3,
            leading=16,
            leftIndent=12,
            textColor=colors.HexColor("#284A70"),
            backColor=colors.HexColor("#EEF6FF"),
            borderPadding=8,
            borderColor=colors.HexColor("#BED8F5"),
            borderWidth=0.6,
            borderRadius=8,
            spaceAfter=8,
        )
    )
    return styles


def flush_buffer(story, buffer, styles):
    if not buffer:
        return
    text = " ".join(buffer).strip()
    if text:
        story.append(Paragraph(html.escape(text), styles["BodyCN"]))
    buffer.clear()


def main():
    OUTPUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    styles = build_styles()
    story = []
    buffer: list[str] = []
    in_code = False
    code_lines: list[str] = []
    table_lines: list[str] = []

    for raw_line in INPUT_MD.read_text(encoding="utf-8").splitlines():
        line = raw_line.rstrip()
        stripped = line.strip()

        if stripped.startswith("```"):
            flush_buffer(story, buffer, styles)
            if in_code:
                story.append(Preformatted("\n".join(code_lines), styles["TableCN"]))
                code_lines = []
                in_code = False
            else:
                in_code = True
            continue

        if in_code:
            code_lines.append(line)
            continue

        if stripped.startswith("|"):
            flush_buffer(story, buffer, styles)
            if stripped.replace("|", "").replace("-", "").strip():
                table_lines.append(line)
            continue

        if table_lines:
            story.append(Preformatted("\n".join(table_lines), styles["TableCN"]))
            table_lines = []

        if not stripped:
            flush_buffer(story, buffer, styles)
            story.append(Spacer(1, 4))
            continue

        if stripped.startswith("# "):
            flush_buffer(story, buffer, styles)
            story.append(Paragraph(html.escape(stripped[2:]), styles["TitleCN"]))
            continue

        if stripped.startswith("## "):
            flush_buffer(story, buffer, styles)
            story.append(Paragraph(html.escape(stripped[3:]), styles["H2CN"]))
            continue

        if stripped.startswith("### "):
            flush_buffer(story, buffer, styles)
            story.append(Paragraph(html.escape(stripped[4:]), styles["H3CN"]))
            continue

        if stripped.startswith("> "):
            flush_buffer(story, buffer, styles)
            story.append(Paragraph(html.escape(stripped[2:]), styles["QuoteCN"]))
            continue

        if stripped.startswith("- "):
            flush_buffer(story, buffer, styles)
            story.append(Paragraph(html.escape(stripped), styles["BulletCN"]))
            continue

        if stripped.startswith("**") and stripped.endswith("**") and len(stripped) > 4:
            flush_buffer(story, buffer, styles)
            story.append(Paragraph(html.escape(stripped.strip("*")), styles["MetaCN"]))
            continue

        buffer.append(stripped)

    flush_buffer(story, buffer, styles)
    if table_lines:
        story.append(Preformatted("\n".join(table_lines), styles["TableCN"]))
    if code_lines:
        story.append(Preformatted("\n".join(code_lines), styles["TableCN"]))

    doc = SimpleDocTemplate(
        str(OUTPUT_PDF),
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="OPC Globe Interview Solution",
    )
    doc.build(story)
    print(f"wrote {OUTPUT_PDF}")


if __name__ == "__main__":
    main()
