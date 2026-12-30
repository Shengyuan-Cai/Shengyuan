#!/usr/bin/env python3
"""Encrypt the private gallery for the website.

Photos:      private/gallery/          (stays on this computer, ignored by git)
Captions:    private/gallery/captions.json   (photos are shown in this order)
Passphrase:  private/passphrase.txt    (edit it to choose your own, at least 16 characters)
Result:      assets/media/private-gallery.bin   (the only part that is published)

Run it after changing any of these:  python3 scripts/lock-gallery.py
"""
import base64, json, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / 'private/gallery'
PASSPHRASE = ROOT / 'private/passphrase.txt'
RESULT = ROOT / 'assets/media/private-gallery.bin'
ROUNDS = '600000'  # same number in assets/js/private-gallery.js

if len(PASSPHRASE.read_text().strip()) < 16:
    sys.exit('The passphrase needs at least 16 characters: everybody can download the encrypted file.')

captions = {k.lower(): v for k, v in json.loads((PHOTOS / 'captions.json').read_text()).items()}
order = list(captions)
place = lambda p: (order.index(p.name.lower()) if p.name.lower() in order else len(order), p.name.lower())
photos = []
with tempfile.TemporaryDirectory() as folder:
    for i, photo in enumerate(sorted(PHOTOS.iterdir(), key=place)):
        if photo.suffix.lower() not in {'.jpg', '.jpeg', '.png', '.heic', '.webp'}:
            continue
        small = Path(folder) / f'{i}.jpg'
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '1400', photo, '--out', small],
                       check=True, stdout=subprocess.DEVNULL)
        photos.append({'caption': captions.get(photo.name.lower(), ''), 'jpeg': base64.b64encode(small.read_bytes()).decode()})

subprocess.run(['openssl', 'enc', '-aes-256-cbc', '-pbkdf2', '-md', 'sha256', '-iter', ROUNDS, '-salt',
                '-pass', f'file:{PASSPHRASE}', '-out', RESULT],
               input=json.dumps({'gallery': photos}).encode(), check=True)
print(f'{len(photos)} photos locked in {RESULT.relative_to(ROOT)} ({RESULT.stat().st_size // 1024} KB)')
