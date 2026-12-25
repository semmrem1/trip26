"""Zeitachse -> alle Bewegungen der Reise in zeitlicher Reihenfolge, mit Verkehrsmittel.

Aufruf: python3 bewegungen.py Timeline.json
Punkte im Umkreis von 120 km um Zürich werden nie ausgegeben, nur der Flughafen selbst.
"""
import json, math, subprocess, sys
from collections import Counter
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, shape
from timezonefinder import TimezoneFinder

ZRH = (47.458, 8.555)
S = json.loads(subprocess.check_output(["node", "-e", "import('./stations.mjs').then(m=>console.log(JSON.stringify(m.default)))"]))
LAND = json.loads(subprocess.check_output(["node", "-e", """
import('topojson-client').then(t=>{const w=JSON.parse(require('fs').readFileSync('../node_modules/world-atlas/land-10m.json'));
process.stdout.write(JSON.stringify(t.feature(w,w.objects.land)))})"""]))
flaechen = [p for f in LAND["features"] for p in (shape(f["geometry"]).geoms if f["geometry"]["type"] == "MultiPolygon" else [shape(f["geometry"])])]
baum = STRtree(flaechen)
# Seen fehlen in den Landdaten: grobe Umrisse
SEEN = [Polygon([(-91.29, 14.70), (-91.24, 14.735), (-91.17, 14.73), (-91.12, 14.67), (-91.17, 14.63), (-91.26, 14.65)]),
        Polygon([(-69.085, -16.15), (-69.18, -16.14), (-69.6, -16.0), (-69.94, -15.835), (-69.9, -15.7), (-69.3, -15.6), (-69.0, -15.95), (-69.02, -16.1)])]
tzf = TimezoneFinder()
dt = lambda s: datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(timezone.utc)
geo = lambda s: tuple(map(float, s[4:].split(",")))


def km(a, b):
    r = math.radians
    h = math.sin(r(b[0] - a[0]) / 2) ** 2 + math.cos(r(a[0])) * math.cos(r(b[0])) * math.sin(r(b[1] - a[1]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(min(1, h)))


def auf_see(p):
    q = Point(p[1], p[0])
    if any(s.contains(q) for s in SEEN):
        return True
    return not len(baum.query(q, predicate="dwithin", distance=0.004))


def seeanteil(pts):
    """Anteil der Strecke auf dem Wasser, alle 400 m geprüft."""
    n = w = 0
    for a, b in zip(pts, pts[1:]):
        k = max(1, int(km(a, b) / 0.4))
        for j in range(k):
            f = (j + 0.5) / k
            n += km(a, b) / k
            w += km(a, b) / k * auf_see((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    return w / n if n else 0


def rdp(p, e):
    if len(p) < 3:
        return p
    (y0, x0), (y1, x1) = p[0][1], p[-1][1]
    c = math.cos(math.radians(y0))
    A, B = (x1 - x0) * c, y1 - y0
    L = A * A + B * B
    best = k = 0
    for i in range(1, len(p) - 1):
        X, Y = (p[i][1][1] - x0) * c, p[i][1][0] - y0
        u = max(0, min(1, (X * A + Y * B) / L)) if L else 0
        D = math.hypot(X - u * A, Y - u * B)
        if D > best:
            best, k = D, i
    return rdp(p[: k + 1], e)[:-1] + rdp(p[k:], e) if best > e else [p[0], p[-1]]


laenge = lambda pts: sum(km(a, b) for a, b in zip(pts, pts[1:]))
E, spur = [], []
for x in json.load(open(sys.argv[1])):
    if not "2025-11-30" <= x["startTime"][:10] <= "2026-05-28":
        continue
    t0, t1 = dt(x["startTime"]), dt(x["endTime"])
    for p in x.get("timelinePath", []):
        spur.append((t0 + timedelta(minutes=float(p["durationMinutesOffsetFromStartTime"])), geo(p["point"])))
    if "visit" in x and x["visit"].get("hierarchyLevel", "0") == "0":
        q = geo(x["visit"]["topCandidate"]["placeLocation"])
        E.append([t0, t1, None, q, q, 1])
    if "activity" in x:
        a = x["activity"]
        E.append([t0, t1, a["topCandidate"]["type"], geo(a["start"]), geo(a["end"]), float(a["topCandidate"]["probability"])])
E.sort(key=lambda e: e[0])
spur.sort(key=lambda t: t[0])
fern = lambda p: km(p, ZRH) > 120
E = [e for e in E if fern(e[3]) or fern(e[4])]
E[0][3] = E[-1][4] = ZRH
spur = [p for p in spur if fern(p[1])]
# Fahrten über Nacht ohne Aufzeichnung: Ankunft nach üblicher Fahrzeit annehmen
for e in E:
    if e[2] == "in passenger vehicle" and e[1] - e[0] > timedelta(hours=12) and km(e[3], e[4]) < 200:
        e[1] = e[0] + timedelta(hours=km(e[3], e[4]) / 40)

T0 = datetime(2025, 11, 30, tzinfo=timezone.utc)
minuten = lambda t: (t - T0).total_seconds() / 60
versatz = lambda t, p: ZoneInfo(tzf.timezone_at(lng=p[1], lat=p[0]) or "UTC").utcoffset(t).total_seconds() / 60
datum = lambda t, p: (t + timedelta(minutes=versatz(t, p))).strftime("%Y-%m-%d")


def zielstation(t, p):
    """Verkehrsmittel der Etappe, die an diesem Tag oder dem nächsten ansteht."""
    d = datum(t, p)
    for i, s in enumerate(S[1:], 1):
        if d <= s[2]:
            return (i, s[5]) if s[2] == d else (i, "")
    return len(S) - 1, "flug"


# An diesen Tagen ging es der Küste entlang, nicht über das Wasser (grobe Aufzeichnung)
KEIN_SCHIFF = [("2025-12-07 13", "2025-12-22 04"), ("2025-12-22 09", "2026-01-02 12"), ("2026-02-13 00", "2026-02-25 00"), ("2026-04-20 00", "2026-04-22 00")]
moorea = lambda q: -17.62 < q[0] < -17.45 and -149.95 < q[1] < -149.75


def wasser(t, pts):
    """Führt die Strecke übers Wasser?"""
    o = (t + timedelta(minutes=versatz(t, pts[0]))).strftime("%Y-%m-%d %H")
    if o[:10] == "2025-12-22" and pts[0][1] > 174.5 and pts[-1][1] < 174.2:
        return True  # Fähre Wellington nach Picton
    if any(a <= o < b for a, b in KEIN_SCHIFF) or moorea(pts[0]) and moorea(pts[-1]):
        return False
    return laenge(pts) > 1.5 and seeanteil(pts) > 0.55


camper = ("2025-12-07", "2026-01-04")


def mittel(art, t0, t1, pts, p, geschaetzt=False):
    n, luft, h = laenge(pts), km(pts[0], pts[-1]), max((t1 - t0).total_seconds() / 3600, 0.02)
    etappe = zielstation(t0, pts[0])[1]
    if art == "flying" or (luft > 300 and (luft / h > 230 or etappe == "flug")):
        return "flug"
    if wasser(t0, pts):
        return "schiff"
    if art == "in ferry" and etappe != "bahn" or art == "sailing":
        return "schiff"
    if etappe == "bahn" and -13.3 < pts[-1][0] < -13.1 and pts[0][1] < -72.2 and n > 15:
        return "bahn"
    if art in ("in train", "in tram", "in subway"):
        return "bahn"
    if art == "in bus":
        return "bus"
    if art == "skiing":
        return "fuss"
    if art == "cycling":
        return "velo" if p >= 0.5 else "fuss" if n / h < 7 else "auto"
    if art == "walking" and n / h < 9:
        return "fuss"
    if etappe == "bus" and n > 25 or zielstation(t1, pts[-1])[1] == "bus" and n > 200:
        return "bus"
    return "van" if camper[0] <= datum(t0, pts[0]) <= camper[1] else "auto"


B, ort, seit = [], ZRH, E[0][0]


def dazu(art, t0, t1, a, b, p, vorher=None):
    global B
    roh = [(t, q) for t, q in spur if t0 < t < t1]
    if art == "flying":
        roh = []
    pts = [(t0, a)]
    # einzelne Ausreisser weglassen
    for i, (t, q) in enumerate(roh):
        n = roh[i + 1][1] if i + 1 < len(roh) else b
        if km(pts[-1][1], q) > 2 and km(pts[-1][1], q) + km(q, n) > 3 * max(1, km(pts[-1][1], n)):
            continue
        pts.append((t, q))
    pts.append((t1, b))
    m = mittel(art, t0, t1, [q for _, q in pts], p)
    if m == "fuss":
        # An- und Rückfahrt, die als Spaziergang aufgezeichnet wurde, abtrennen
        schnell = lambda u, v: km(u[1], v[1]) > 1.5 and km(u[1], v[1]) / max(0.02, (v[0] - u[0]).total_seconds() / 3600) > 15
        teile = [[None, [pts[0]]]]
        for u, v in zip(pts, pts[1:]):
            x = "auto" if schnell(u, v) else "fuss"
            if teile[-1][0] in (None, x):
                teile[-1][0] = x
            else:
                teile.append([x, [u]])
            teile[-1][1].append(v)
        for x, q in teile:
            B.append([("van" if camper[0] <= datum(t0, a) <= camper[1] else "auto") if x == "auto" else x, q, vorher])
        return
    # lange Pausen unterwegs teilen die Fahrt
    teil = [pts[0]]
    for u, v in zip(pts, pts[1:]):
        h = (v[0] - u[0]).total_seconds() / 3600
        if m != "flug" and h > 2 and km(u[1], v[1]) / h < 3 and len(pts) > 2:
            B.append([m, teil, vorher])
            teil = [(max(u[0], v[0] - timedelta(hours=max(0.05, km(u[1], v[1]) / 20))), u[1])]
        teil.append(v)
    B.append([m, teil, vorher])


for e in E:
    t0, t1, art, a, b, p = e
    luecke = km(ort, a)
    if luecke > 0.4 and B:
        # nicht aufgezeichnetes Stück: eigenes Schiff/eigene Fahrt, sonst Teil der folgenden Bewegung
        see = luecke > 3 and wasser(t0, [ort, a])
        tempo = 38 if see else 55 if luecke > 3 else 5
        start = max(t0 - timedelta(hours=luecke / tempo), seit)
        if start >= t0:
            start = t0 - timedelta(minutes=1)
        if art and art != "flying" and not see and (art != "walking" or luecke < 1.5) and not (luecke > 30 and zielstation(t0, a)[1] == "bahn"):
            a, t0 = ort, start
        else:
            fehlt = timedelta(hours=luecke / tempo) - (t0 - start)
            if not art and fehlt > timedelta(0):
                t0 = min(t0 + fehlt, t1 - timedelta(minutes=1))
            dazu("in ferry" if see else "in passenger vehicle" if luecke > 2 else "walking", start, t0, ort, a, 0, "geschaetzt")
    if art:
        dazu(art, t0, t1, a, b, p)
        seit = t0
    else:
        seit = t0
    ort = b

# aufräumen, zusammenfassen, vereinfachen
aus, letzte = [], -1e9
for m, pts, g in B:
    n = laenge([q for _, q in pts])
    if n < (0.25 if m == "fuss" else 0.4):
        continue
    if aus and aus[-1]["m"] == m and m != "flug" and minuten(pts[0][0]) - aus[-1]["roh"][-1][0] < 12 and km(aus[-1]["roh"][-1][1], pts[0][1]) < 1.5:
        aus[-1]["roh"] += [(minuten(t), q) for t, q in pts]
        continue
    aus.append({"m": m, "roh": [(minuten(t), q) for t, q in pts], "g": bool(g)})
ergebnis = []
for b in aus:
    r = b["roh"]
    p = r if b["m"] == "flug" else rdp(r, 0.0003 if b["m"] in ("fuss", "velo") else 0.0012)
    if b["m"] == "flug":
        p = [r[0], r[-1]]
    zeiten = []
    for t, _ in p:
        t = max(t, letzte + 0.1)
        zeiten.append(round(t, 1))
        letzte = t
    mitte = lambda t: T0 + timedelta(minutes=t)
    st = 4 if b["m"] in ("fuss", "velo") else 3
    ergebnis.append({"m": b["m"], "t": zeiten, "p": [[round(q[1], st), round(q[0], st)] for _, q in p],
                     "a": versatz(mitte(zeiten[0]), p[0][1]), "z": versatz(mitte(zeiten[-1]), p[-1][1]), **({"g": 1} if b["g"] else {})})

# Ankunft an jeder Station
ankunft, j = [round(ergebnis[0]["t"][0] - 60, 1)], 0
for i, s in enumerate(S[1:], 1):
    ziel, r = (s[3], s[4]), 3
    treffer = None
    while treffer is None and r < 40:
        for k in range(j, len(ergebnis)):
            e = ergebnis[k]
            tag = (T0 + timedelta(minutes=e["t"][-1] + e["z"])).strftime("%Y-%m-%d")
            if tag > (datetime.fromisoformat(s[2]) + timedelta(days=1)).strftime("%Y-%m-%d"):
                break
            if tag >= (datetime.fromisoformat(s[2]) - timedelta(days=1)).strftime("%Y-%m-%d") and km((e["p"][-1][1], e["p"][-1][0]), ziel) < r:
                treffer = k
                break
        if treffer is None and r > 10:
            for k in range(j, len(ergebnis)):
                e = ergebnis[k]
                for t, q in zip(e["t"], e["p"]):
                    if (T0 + timedelta(minutes=t + e["z"])).strftime("%Y-%m-%d") == s[2] and km((q[1], q[0]), ziel) < r:
                        treffer, zeit = k, t
                        break
                if treffer is not None:
                    break
            if treffer is not None:
                j = treffer
                ankunft.append(zeit)
                break
        r *= 1.8
    if len(ankunft) > i:
        continue
    if treffer is None:
        print("ohne Ankunft:", i, s[0], s[2])
        o = versatz(T0, ziel)
        ankunft.append(round(max((datetime.fromisoformat(s[2]).replace(tzinfo=timezone.utc) - T0).total_seconds() / 60 + 720 - o, ankunft[-1] + 60), 1))
        continue
    j = treffer + 1
    ankunft.append(ergebnis[treffer]["t"][-1])
json.dump({"b": ergebnis, "ankunft": ankunft}, open("bewegungen.json", "w"), separators=(",", ":"))

if __name__ == "__main__":
    z, w = Counter(), Counter()
    for e in ergebnis:
        z[e["m"]] += 1
        w[e["m"]] += laenge([(q[1], q[0]) for q in e["p"]])
    print(len(ergebnis), "Bewegungen", sum(len(e["p"]) for e in ergebnis), "Punkte", {k: (z[k], round(w[k])) for k in z})
    if "-v" in sys.argv:
        for i, (s, t) in enumerate(zip(S, ankunft)):
            print(i, s[0], s[2], (T0 + timedelta(minutes=t)).strftime("%d.%m %H:%M UTC"))
        for e in ergebnis:
            n = laenge([(q[1], q[0]) for q in e["p"]])
            if n > 25 or e["m"] in ("schiff", "bahn", "bus", "velo"):
                f = lambda t, o: (T0 + timedelta(minutes=t + o)).strftime("%d.%m %H:%M")
                print(e["m"], f(e["t"][0], e["a"]), f(e["t"][-1], e["z"]), round(n, 1), "km", e["p"][0], e["p"][-1], "geschätzt" if "g" in e else "")
