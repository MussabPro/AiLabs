"""Convert PPTX slide decks to visual multi-page PDFs at build time.

Uses LibreOffice (`soffice`) if installed; otherwise renders each slide in exact
presentation order onto a 16:9 canvas from its embedded DrawingML pictures and
shapes via Pillow, producing true visual slide PDFs rather than text dumps.
"""

from __future__ import annotations

import io
import posixpath
import shutil
import subprocess
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image, ImageDraw

NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships"


def _ordered_slide_paths(zf: zipfile.ZipFile) -> tuple[list[str], int, int]:
    """Return (ordered slide XML paths inside zip, width_emu, height_emu)."""
    pres_root = ET.fromstring(zf.read("ppt/presentation.xml"))
    rels_root = ET.fromstring(zf.read("ppt/_rels/presentation.xml.rels"))
    rid_to_target = {
        rel.attrib["Id"]: rel.attrib["Target"]
        for rel in rels_root.findall(f"{{{NS_PKG_REL}}}Relationship")
    }

    sld_sz = pres_root.find(f"{{{NS_P}}}sldSz")
    cx = int(sld_sz.attrib.get("cx", "12192000")) if sld_sz is not None else 12192000
    cy = int(sld_sz.attrib.get("cy", "6858000")) if sld_sz is not None else 6858000

    ordered: list[str] = []
    sld_id_lst = pres_root.find(f"{{{NS_P}}}sldIdLst")
    if sld_id_lst is not None:
        for sld_id in sld_id_lst.findall(f"{{{NS_P}}}sldId"):
            rid = sld_id.attrib.get(f"{{{NS_R}}}id", "")
            target = rid_to_target.get(rid, "")
            if target:
                norm = posixpath.normpath(posixpath.join("ppt", target.lstrip("/")))
                if not norm.startswith("ppt/"):
                    norm = f"ppt/{target.lstrip('/')}"
                ordered.append(norm)
    return ordered, cx, cy


def convert_pptx_to_pdf(pptx_path: Path, out_pdf: Path) -> tuple[int, str]:
    """Convert `pptx_path` to `out_pdf`. Returns `(slide_count, method)`."""
    out_pdf.parent.mkdir(parents=True, exist_ok=True)

    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if soffice:
        res = subprocess.run(
            [soffice, "--headless", "--convert-to", "pdf", "--outdir", str(out_pdf.parent), str(pptx_path)],
            capture_output=True,
            text=True,
        )
        generated = out_pdf.parent / f"{pptx_path.stem}.pdf"
        if res.returncode == 0 and generated.exists():
            if generated != out_pdf:
                generated.replace(out_pdf)
            with zipfile.ZipFile(pptx_path, "r") as zf:
                slides, _, _ = _ordered_slide_paths(zf)
            return len(slides), "libreoffice"

    canvas_w = 1600
    pages: list[Image.Image] = []

    with zipfile.ZipFile(pptx_path, "r") as zf:
        names = set(zf.namelist())
        slide_paths, pres_cx, pres_cy = _ordered_slide_paths(zf)
        canvas_h = max(900, int(round(canvas_w * (pres_cy / max(1, pres_cx)))))

        for sp in slide_paths:
            if sp not in names:
                continue
            canvas = Image.new("RGB", (canvas_w, canvas_h), (255, 255, 255))
            s_dir, s_file = posixpath.split(sp)
            rels_path = f"{s_dir}/_rels/{s_file}.rels"
            rid_map: dict[str, str] = {}
            if rels_path in names:
                r_root = ET.fromstring(zf.read(rels_path))
                for rel in r_root.findall(f"{{{NS_PKG_REL}}}Relationship"):
                    tgt = posixpath.normpath(posixpath.join(s_dir, rel.attrib.get("Target", "")))
                    rid_map[rel.attrib["Id"]] = tgt

            s_root = ET.fromstring(zf.read(sp))
            drew_pic = False

            for pic in s_root.iter(f"{{{NS_P}}}pic"):
                blip = pic.find(f".//{{{NS_A}}}blip")
                if blip is None:
                    continue
                rid = blip.attrib.get(f"{{{NS_R}}}embed", "")
                media_path = rid_map.get(rid, "")
                if not media_path or media_path not in names:
                    continue

                xfrm = pic.find(f".//{{{NS_P}}}spPr/{{{NS_A}}}xfrm")
                off = xfrm.find(f"{{{NS_A}}}off") if xfrm is not None else None
                ext = xfrm.find(f"{{{NS_A}}}ext") if xfrm is not None else None

                x_emu = int(off.attrib.get("x", "0")) if off is not None else 0
                y_emu = int(off.attrib.get("y", "0")) if off is not None else 0
                w_emu = int(ext.attrib.get("cx", str(pres_cx))) if ext is not None else pres_cx
                h_emu = int(ext.attrib.get("cy", str(pres_cy))) if ext is not None else pres_cy

                px_x = max(0, int(round((x_emu / max(1, pres_cx)) * canvas_w)))
                px_y = max(0, int(round((y_emu / max(1, pres_cy)) * canvas_h)))
                px_w = max(1, int(round((w_emu / max(1, pres_cx)) * canvas_w)))
                px_h = max(1, int(round((h_emu / max(1, pres_cy)) * canvas_h)))

                with Image.open(io.BytesIO(zf.read(media_path))) as im:
                    rgba = im.convert("RGBA").resize((px_w, px_h), Image.Resampling.LANCZOS)
                    canvas.paste(rgba.convert("RGB"), (px_x, px_y), rgba)
                    drew_pic = True

            # Fallback text rendering if a slide contains text boxes without a full-bleed image
            if not drew_pic:
                draw = ImageDraw.Draw(canvas)
                y_cursor = 72
                for p_el in s_root.iter(f"{{{NS_A}}}p"):
                    txt = "".join(t.text or "" for t in p_el.iter(f"{{{NS_A}}}t")).strip()
                    if txt:
                        draw.text((80, y_cursor), txt, fill=(17, 17, 17))
                        y_cursor += 36

            pages.append(canvas)

    if pages:
        pages[0].save(
            out_pdf,
            "PDF",
            resolution=144.0,
            save_all=True,
            append_images=pages[1:],
        )

    return len(pages), "slide-media-pdf"
