"""Transcrit un enregistrement de cours (1 h, 2 h, 3 h…) avec Whisper, en local et gratuitement.
Usage : python -I outils/transcrire.py "cours/mon_cours.m4a"
Écrit transcriptions/<nom>.txt (horodaté). Utilise la carte graphique NVIDIA si possible, sinon le processeur.
"""
import glob
import os
import sys
import time


def add_cuda_dlls():
    """Rend visibles les DLL CUDA installées par pip (nvidia-cublas / nvidia-cudnn) sous Windows."""
    for base in sys.path:
        for d in glob.glob(os.path.join(base, "nvidia", "*", "bin")):
            try:
                os.add_dll_directory(d)
                os.environ["PATH"] = d + os.pathsep + os.environ.get("PATH", "")
            except Exception:
                pass


def fmt(t):
    t = int(t)
    return f"{t // 3600:02d}:{t // 60 % 60:02d}:{t % 60:02d}"


def load_model():
    from faster_whisper import WhisperModel
    local = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modele-whisper")
    if os.environ.get("WHISPER_MODEL"):
        name = os.environ["WHISPER_MODEL"]
    elif os.path.exists(os.path.join(local, "model.bin")):
        name = local  # modèle téléchargé une fois pour toutes (large-v3-turbo)
    else:
        name = "small"  # modèle de secours, en attendant le téléchargement du grand modèle
        os.environ.setdefault("HF_HUB_OFFLINE", "1")  # déjà sur le PC : pas besoin d'internet
        print("(Grand modèle pas encore téléchargé : utilisation du modèle « small », un peu moins précis)", flush=True)
    try:
        return WhisperModel(name, device="cuda", compute_type="float16"), "GPU"
    except Exception as e:
        print(f"(GPU indisponible : {e}) -> processeur, plus lent", flush=True)
        return WhisperModel(name, device="cpu", compute_type="int8"), "CPU"


def main(src):
    sys.stdout.reconfigure(encoding="utf-8")
    add_cuda_dlls()
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_dir = os.path.join(root, "transcriptions")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, os.path.splitext(os.path.basename(src))[0] + ".txt")

    t0 = time.time()
    model, dev = load_model()
    segments, info = model.transcribe(
        src, language=None, vad_filter=True, beam_size=5,
        vad_parameters={"min_silence_duration_ms": 1000},
        initial_prompt="University lecture on African American and Southern literature: Toni Morrison, Sula, "
                       "Claudia Rankine, Flannery O'Connor, James Baldwin, Harriet Jacobs.",
    )
    total = info.duration or 1
    print(f"Transcription ({dev}) : {os.path.basename(src)} — {fmt(total)} d'audio, langue détectée : {info.language}", flush=True)
    last = -1
    with open(out + ".part", "w", encoding="utf-8") as f:
        f.write(f"# Transcription : {os.path.basename(src)}\n# Durée : {fmt(total)} — langue : {info.language}\n\n")
        for seg in segments:
            f.write(f"[{fmt(seg.start)}] {seg.text.strip()}\n")
            pct = int(seg.end / total * 100)
            if pct >= last + 5:
                last = pct
                print(f"  {pct}%  ({fmt(seg.end)} / {fmt(total)})", flush=True)
    os.replace(out + ".part", out)
    print(f"OK -> {out}  ({int(time.time() - t0)} s)", flush=True)
    print(f"DUREE={fmt(total)}", flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
