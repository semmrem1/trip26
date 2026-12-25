"""Bereitet die ausgewählten Fotos auf: drehen, sRGB, zuschneiden, verkleinern, ohne Metadaten."""
import io, json, os, sys
from PIL import Image, ImageCms, ImageOps

QUELLE, ZIEL = sys.argv[1], sys.argv[2]
# Datei: (Stationsindex, Name, Legende, Ausschnitt in Prozent links/oben/rechts/unten)
AUSWAHL = {
    "5F674DE5": (1, "sydney", "Harbour Bridge in Sydney", (0, 0, 56.5, 100)),
    "DSC00353": (8, "tongariro", "Mount Ngauruhoe im Tongariro-Nationalpark", None),
    "DSC00614": (16, "milford-sound", "Milford Sound", None),
    "IMG_0877": (17, "tekapo", "Lupinen am Lake Tekapo", None),
    "IMG_7953": (26, "lalomanu", "Küstenstrasse im Südosten von Upolu", None),
    "dji_fly_20260131": (33, "moorea", "Bucht auf Moorea", None),
    "DSC00940": (36, "perito-moreno", "Perito-Moreno-Gletscher", None),
    "IMG_2151": (37, "torres-del-paine", "Torres del Paine", None),
    "dji_fly_20260227": (40, "uyuni", "Spiegelung im Salar de Uyuni", (12.5, 0, 79, 100)),
    "IMG_3303": (45, "machu-picchu", "Machu Picchu", None),
    "IMG_3625": (48, "kicker-rock", "Kicker Rock vor San Cristóbal", None),
    "IMG_1511": (53, "san-blas", "Insel im San-Blas-Archipel", None),
    "IMG_4641": (59, "bahia-drake", "Strand bei Bahía Drake", None),
    "IMG_3588": (62, "acatenango", "Morgendämmerung am Acatenango", None),
    "IMG_9449": (67, "rendezvous-caye", "Rendezvous Caye", (10, 0, 100, 100)),
    "IMG_3789": (70, "oaxaca", "Kakteenallee in Oaxaca", (15.2, 0, 100, 100)),
    "IMG_4253": (72, "mazunte", "Abendhimmel über Mazunte", None),
}
srgb = ImageCms.createProfile("sRGB")
os.makedirs(ZIEL, exist_ok=True)
fotos = {}
for datei in sorted(os.listdir(QUELLE)):
    treffer = [v for k, v in AUSWAHL.items() if datei.startswith(k)]
    if not treffer:
        continue
    station, name, text, schnitt = treffer[0]
    bild = Image.open(os.path.join(QUELLE, datei))
    icc = bild.info.get("icc_profile")
    bild = ImageOps.exif_transpose(bild).convert("RGB")
    if icc:
        bild = ImageCms.profileToProfile(bild, ImageCms.ImageCmsProfile(io.BytesIO(icc)), srgb)
    if schnitt:
        b, h = bild.size
        bild = bild.crop((int(b * schnitt[0] / 100), int(h * schnitt[1] / 100), int(b * schnitt[2] / 100), int(h * schnitt[3] / 100)))
    sauber = Image.new("RGB", bild.size)
    sauber.paste(bild)
    gross = ImageOps.contain(sauber, (1800, 1600))
    gross.save(f"{ZIEL}/{name}.jpg", quality=82, progressive=True)
    klein = sauber.resize((round(sauber.width * 256 / sauber.height), 256), Image.Resampling.LANCZOS)
    klein.save(f"{ZIEL}/{name}-klein.jpg", quality=80)
    fotos[station] = [{"klein": f"fotos/{name}-klein.jpg", "gross": f"fotos/{name}.jpg", "text": text, "b": klein.width}]
json.dump(fotos, open("fotos.json", "w"), ensure_ascii=False, indent=1)
print(len(fotos), "Fotos")
