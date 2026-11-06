"""Extrait le texte d'un PDF ou d'un .docx pour la mise à jour de l'appli.
Usage : python -I outils/extraire.py "cours/fichier.pdf"
Les pages presque sans texte (images, diapos) sont enregistrées en PNG dans outils/_pages/<nom>/.
"""
import os
import sys
import zipfile
import re

def docx_text(path):
    with zipfile.ZipFile(path) as z:
        xml = z.read("word/document.xml").decode("utf8", "ignore")
    xml = re.sub(r"</w:p>", "\n", xml)
    return re.sub(r"<[^>]+>", "", xml)

def pdf_text(path):
    import fitz  # PyMuPDF
    here = os.path.dirname(os.path.abspath(__file__))
    name = os.path.splitext(os.path.basename(path))[0]
    out_dir = os.path.join(here, "_pages", re.sub(r"[^\w-]+", "_", name))
    doc = fitz.open(path)
    images = []
    for i, page in enumerate(doc, 1):
        text = page.get_text().strip()
        print(f"\n===== Page {i} =====")
        print(text)
        if len(text) < 200:
            os.makedirs(out_dir, exist_ok=True)
            img = os.path.join(out_dir, f"page-{i:02d}.png")
            page.get_pixmap(dpi=90).save(img)
            images.append(img)
    if images:
        print("\n===== Pages enregistrées en image (à lire avec l'outil Read) =====")
        for img in images:
            print(img)

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    p = sys.argv[1]
    ext = os.path.splitext(p)[1].lower()
    if ext == ".pdf":
        pdf_text(p)
    elif ext == ".docx":
        print(docx_text(p))
    else:
        with open(p, encoding="utf-8", errors="ignore") as f:
            print(f.read())
