import numpy as np
from pathlib import Path

base = Path(r"f:\crop resrach peper\testing 2\sickle_dataset-002\images")

for sensor in ["S2", "S1", "L8"]:
    d = base / sensor / "npy" / "100"
    if not d.exists():
        print(f"{sensor}/100 does not exist")
        continue
    files = sorted(d.glob("*.npy"))[:3]
    for f in files:
        arr = np.load(f, allow_pickle=True)
        print(f"{sensor}/{f.name}: shape={arr.shape}, dtype={arr.dtype}, min={arr.min():.6f}, max={arr.max():.6f}, mean={arr.mean():.6f}, p2={np.percentile(arr,2):.4f}, p98={np.percentile(arr,98):.4f}")
