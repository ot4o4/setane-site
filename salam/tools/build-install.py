#!/usr/bin/env python3
"""Icônes, écran de démarrage et profil iPhone (Web Clip) de la version web SETANE.

    python3 tools/build-install.py      # écrit dans ~/Work/setane-web/
"""
import plistlib
import uuid
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
URL = "https://hermes11.vps.webdock.cloud/setane/app/"
BG = (11, 10, 8)

logo = Image.open(ROOT / "logo_setane.png").convert("RGBA")


def icon(size, scale=0.82):
    im = Image.new("RGBA", (size, size), BG + (255,))
    s = int(size * scale)
    lg = logo.resize((s, s), Image.LANCZOS)
    im.paste(lg, ((size - s) // 2, (size - s) // 2), lg)
    return im.convert("RGB")


for n in (180, 192, 512):
    icon(n).save(ROOT / f"icon-{n}.png", optimize=True)
icon(512, 0.62).save(ROOT / "icon-maskable.png", optimize=True)     # zone sûre Android
icon(512).save(ROOT / "icon-512.png", optimize=True)

# écran de démarrage iPhone (portrait)
sp = Image.new("RGB", (1170, 2532), BG)
lg = logo.resize((360, 360), Image.LANCZOS)
sp.paste(lg, ((1170 - 360) // 2, 1000), lg)
sp.save(ROOT / "splash.png", optimize=True)

# profil Web Clip : une icône SETANE plein écran sur l'écran d'accueil, en un geste
buf = BytesIO()
icon(180).save(buf, "PNG")
ns = uuid.UUID("6f1d3a52-5e0b-4b1e-9a77-5e7a5e7a5e7a")
clip = {
    "PayloadType": "com.apple.webClip.managed",
    "PayloadVersion": 1,
    "PayloadIdentifier": "sn.ot4o4.setane.webclip",
    "PayloadUUID": str(uuid.uuid5(ns, "webclip")).upper(),
    "PayloadDisplayName": "SETANE",
    "PayloadDescription": "Ajoute SETANE sur l'écran d'accueil",
    "URL": URL,
    "Label": "SETANE",
    "Icon": buf.getvalue(),
    "FullScreen": True,
    "IsRemovable": True,
    "Precomposed": True,
    "IgnoreManifestScope": False,
}
profile = {
    "PayloadType": "Configuration",
    "PayloadVersion": 1,
    "PayloadIdentifier": "sn.ot4o4.setane",
    "PayloadUUID": str(uuid.uuid5(ns, "profile")).upper(),
    "PayloadDisplayName": "SETANE — La TV du monde en direct",
    "PayloadDescription": "Installe l'application SETANE sur l'écran d'accueil. "
                          "Ce profil n'ajoute qu'une icône : il n'a accès à aucune donnée.",
    "PayloadOrganization": "SETANE",
    "PayloadRemovalDisallowed": False,
    "PayloadContent": [clip],
}
(ROOT / "setane.mobileconfig").write_bytes(plistlib.dumps(profile, fmt=plistlib.FMT_XML))
print("icônes, splash et setane.mobileconfig écrits dans", ROOT)
