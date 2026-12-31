"""Replace anonymous keys in one recorded allocation policy on this machine."""
import argparse
import hashlib
import json
from pathlib import Path

from may import rows, require

parser = argparse.ArgumentParser()
parser.add_argument("matrix", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--astra", action="store_true")
args = parser.parse_args()
history = Path(__file__).resolve().parents[2] / "records/4/retail.json"
data = json.loads(history.read_text(encoding="utf-8"))
require(hashlib.sha256(args.matrix.read_bytes()).hexdigest() == data["matrix"],
        "The recorded policy only applies to the original Store Matrix")
require(args.output.suffix.lower() == ".json", "Choose a new JSON file")
model = "gpt-6.3-astra" if args.astra else "deepseek-flash"
policy = next(row["policy"] for row in data["records"] if row["model"] == model)
items = list(rows(args.matrix))[0][1][2:]
keys = [r[0] for r in items if str(r[1]).strip().lower() == "x" and str(r[3] or "").strip()]
require(len(keys) == len(set(keys)) == len(policy["exceptions"]), "Unexpected alias count")
policy["exceptions"] = {k: policy["exceptions"][f"K{i:02}"] for i, k in enumerate(keys, 1)}
with args.output.open("x", encoding="utf-8") as handle:
    json.dump(policy, handle, indent=2)
    handle.write("\n")
