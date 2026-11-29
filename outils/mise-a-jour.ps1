# Mise a jour de l'appli Quiz LLCER
# 1) repere les nouveaux cours dans le dossier "cours"
# 2) demande a Claude Code de creer les quiz, fiches et redactions
# 3) verifie, reconstruit l'appli et la publie sur GitHub (le telephone se met a jour tout seul)
param([switch]$Auto)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$log = Join-Path $PSScriptRoot "journal.txt"
function Say($msg, $color = "White") { Write-Host $msg -ForegroundColor $color; Add-Content -Path $log -Value ("[" + (Get-Date -Format "yyyy-MM-dd HH:mm") + "] " + $msg) -Encoding UTF8 }
function Finish($code) { if (-not $Auto) { Write-Host ""; Read-Host "Appuie sur Entree pour fermer" | Out-Null }; exit $code }

Say "=== Mise a jour de l'appli Quiz LLCER ===" "Cyan"

# --- 1. Nouveaux cours ---
$doneFile = Join-Path $PSScriptRoot "cours-traites.txt"
if (-not (Test-Path $doneFile)) { New-Item -ItemType File $doneFile | Out-Null }
$done = @(Get-Content $doneFile -Encoding UTF8 | ForEach-Object { ($_ -split "\|")[0] })
$files = Get-ChildItem -Path (Join-Path $root "cours") -Recurse -File -Include *.pdf, *.docx, *.txt, *.md, *.mp3, *.m4a, *.wav, *.webm, *.ogg, *.opus, *.aac, *.flac, *.mp4, *.3gp, *.amr
$new = @()
foreach ($f in $files) {
  $h = (Get-FileHash $f.FullName -Algorithm SHA256).Hash
  if ($done -notcontains $h) { $new += [pscustomobject]@{ File = $f; Hash = $h } }
}

if ($new.Count -eq 0) {
  Say "Aucun nouveau cours dans le dossier 'cours'." "Yellow"
} else {
  Say ("Nouveaux cours trouves : " + $new.Count) "Green"
  $new | ForEach-Object { Say ("  - " + $_.File.Name) }

  # Sauvegarde de data.js avant modification
  $bak = Join-Path $PSScriptRoot "_sauvegardes"
  New-Item -ItemType Directory -Force $bak | Out-Null
  $bakFile = Join-Path $bak ("data-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".js")
  Copy-Item (Join-Path $root "data.js") $bakFile
  $resDir = Join-Path $root "resumes"
  New-Item -ItemType Directory -Force $resDir | Out-Null
  $resBefore = @(Get-ChildItem $resDir -Filter *.md | ForEach-Object { $_.Name })

  # Transcription des enregistrements audio (Whisper, en local)
  $audioExt = @(".mp3", ".m4a", ".wav", ".webm", ".ogg", ".opus", ".aac", ".flac", ".mp4", ".3gp", ".amr")
  $lines = @()
  foreach ($n in $new) {
    $rel = Resolve-Path -Relative $n.File.FullName
    if ($audioExt -contains $n.File.Extension.ToLower()) {
      $txt = Join-Path $root ("transcriptions\" + $n.File.BaseName + ".txt")
      if (-not (Test-Path $txt)) {
        Say ("Transcription de " + $n.File.Name + " (environ 5 a 15 minutes pour 3 h de cours)...") "Cyan"
        python -I outils/transcrire.py $n.File.FullName
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path $txt)) { Say ("Echec de la transcription de " + $n.File.Name) "Red"; Finish 1 }
      }
      $lines += "- LECTURE RECORDING: " + $rel + " (recorded " + $n.File.LastWriteTime.ToString("yyyy-MM-dd") + ") -> transcript: " + (Resolve-Path -Relative $txt)
    } else {
      $lines += "- " + $rel
    }
  }

  # Consignes pour Claude Code
  $list = $lines -join "`n"
  $prompt = (Get-Content (Join-Path $PSScriptRoot "CONSIGNES-MISE-A-JOUR.md") -Raw -Encoding UTF8) + "`n`n## New course files to integrate`n" + $list + "`n"
  $promptFile = Join-Path $env:TEMP "quiz-llcer-prompt.md"
  [IO.File]::WriteAllText($promptFile, $prompt, (New-Object System.Text.UTF8Encoding $false))

  Say "Claude analyse les cours, redige les resumes et cree les quiz (10 a 30 minutes)..." "Cyan"
  $allowed = @("Read", "Edit", "Write", "Glob", "Grep", "Bash(python -I outils/extraire.py:*)", "Bash(node outils/verifier.js)", "Bash(node build.js)", "Bash(node outils/resumes.js)", "Artifact")
  Get-Content $promptFile -Raw -Encoding UTF8 | claude -p --permission-mode acceptEdits --allowedTools $allowed
  $claudeCode = $LASTEXITCODE

  node outils/verifier.js
  if ($claudeCode -ne 0 -or $LASTEXITCODE -ne 0) {
    Copy-Item $bakFile (Join-Path $root "data.js") -Force
    Get-ChildItem $resDir -Filter *.md | Where-Object { $resBefore -notcontains $_.Name } | Remove-Item -Force
    Say "Probleme pendant la mise a jour : l'appli n'a pas ete modifiee (ancienne version restauree)." "Red"
    Say "Relance plus tard, ou demande a Claude dans l'application Claude." "Red"
    Finish 1
  }
  $new | ForEach-Object { Add-Content -Path $doneFile -Value ($_.Hash + "|" + $_.File.Name) -Encoding UTF8 }
  Say "Nouveaux cours integres." "Green"
}

# --- 2. Construction ---
node build.js
if ($LASTEXITCODE -ne 0) { Say "Erreur de construction de l'appli." "Red"; Finish 1 }

# --- 3. Publication sur GitHub (mise a jour automatique du telephone) ---
$remote = git remote 2>$null
if (-not $remote) {
  Say "GitHub n'est pas encore configure : l'appli est construite dans le dossier 'docs' mais pas publiee." "Yellow"
  Finish 0
}
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Say "Rien de nouveau a publier." "Yellow"; Finish 0 }
git commit -q -m ("Mise a jour des cours " + (Get-Date -Format "dd/MM/yyyy HH:mm"))
git push -q
if ($LASTEXITCODE -ne 0) { Say "La publication sur GitHub a echoue (connexion internet ?)." "Red"; Finish 1 }
Say "C'est en ligne ! Ouvre l'appli sur ton telephone : elle se met a jour toute seule." "Green"
Finish 0
