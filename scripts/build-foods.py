"""Build a compact search catalog from USDA's April 2018 SR Legacy CSV release."""
import csv
import hashlib
import io
import json
import math
from pathlib import Path
from urllib.request import urlretrieve
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / ".data-cache/sr-legacy.zip"
URL = "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip"
SHA256 = "b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0"
NUTRIENTS = {"1008": "kcal", "1003": "protein", "1005": "carbs", "1004": "fat"}

if not ARCHIVE.exists():
    ARCHIVE.parent.mkdir(exist_ok=True)
    temporary = ARCHIVE.with_suffix(".part")
    urlretrieve(URL, temporary)
    temporary.replace(ARCHIVE)
if hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() != SHA256:
    raise SystemExit("USDA archive hash mismatch. Check the release before importing.")

def rows(archive, name):
    path = next(path for path in archive.namelist() if path.endswith("/" + name))
    with archive.open(path) as file:
        yield from csv.DictReader(io.TextIOWrapper(file, encoding="utf-8-sig"))

def preparation(description):
    words = description.lower().replace(",", " ").split()
    if any(word in words for word in ("cooked", "roasted", "fried", "boiled", "baked", "grilled")):
        return "cooked"
    return "raw" if "raw" in words else "unspecified"

with (ROOT / "scripts/food-names.tsv").open(encoding="utf-8") as file:
    names = {fdc_id: (spanish, aliases.split("|"), state)
             for fdc_id, spanish, aliases, state in csv.reader(file, delimiter="\t")}
with ZipFile(ARCHIVE) as archive:
    macros = {}
    for row in rows(archive, "food_nutrient.csv"):
        nutrient = NUTRIENTS.get(row["nutrient_id"])
        if nutrient and row["amount"]:
            value = float(row["amount"])
            if math.isfinite(value) and value >= 0:
                values = macros.setdefault(row["fdc_id"], {})
                previous = values.setdefault(nutrient, value)
                if previous != value:
                    raise ValueError(f"Conflicting USDA amount for {row['fdc_id']}, {nutrient}")
    foods = []
    for row in rows(archive, "food.csv"):
        fdc_id, english = row["fdc_id"], row["description"]
        values = macros.get(fdc_id, {})
        if len(values) != len(NUTRIENTS):
            continue
        spanish, aliases, state = names.get(fdc_id, (None, [], preparation(english)))
        foods.append({"id": int(fdc_id), "en": english, "es": spanish, "aliases": aliases,
                      "state": state, "per100": values})

missing = names.keys() - {str(food["id"]) for food in foods}
if missing:
    raise ValueError(f"Missing curated FDC entries: {sorted(missing)}")
priority = {int(fdc_id): rank for rank, fdc_id in enumerate(names)}
foods.sort(key=lambda food: (priority.get(food["id"], len(names)), food["id"]))
target = ROOT / "public/data/usda-sr-legacy.json"
target.write_text(json.dumps({"source": "USDA FoodData Central", "version": "SR Legacy 2018-04",
                              "foods": foods}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"{len(foods):,} USDA foods, {len(names)} bilingual, {target.stat().st_size:,} bytes")
