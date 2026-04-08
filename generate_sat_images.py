#!/usr/bin/env python3
"""Generate satellite visualization images from SICKLE .npz data — correct band handling."""
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from pathlib import Path
import warnings
warnings.filterwarnings('ignore')

BASE = Path(r"f:\crop resrach peper\testing 2\sickle_dataset-002\images")
OUT  = Path(r"f:\crop resrach peper\testing 2\visualization\images")
OUT.mkdir(exist_ok=True)

PLOT_IDS = [100, 300, 500, 800, 1200]

# Band mappings (from inspection):
# S2: AOT, B1, B11, B12, B2(blue), B3(green), B4(red), B5, B6, B7, B8(NIR), B8A, B9, SCL, WVP
# S1: VH, VV, angle
# L8: SR_B1, SR_B2(blue), SR_B3(green), SR_B4(red), SR_B5(NIR), SR_B6, SR_B7, ST_B10, ...

def load_npz(sensor, plot_id, max_files=6):
    d = BASE / sensor / "npy" / str(plot_id)
    if not d.exists(): return []
    files = sorted(d.glob("*.npz"))[:max_files]
    out = []
    for f in files:
        try:
            z = np.load(f, allow_pickle=True)
            out.append((f.stem[:10], z))
        except: pass
    return out

def safe_band(npz, key):
    """Extract band, mask nodata, return float array."""
    if key not in npz: return None
    a = npz[key].astype(float)
    a[a < -9000] = np.nan
    return a

def make_rgb(npz, rk, gk, bk):
    """Build RGB with percentile stretch."""
    r, g, b = safe_band(npz, rk), safe_band(npz, gk), safe_band(npz, bk)
    if r is None or g is None or b is None: return None
    rgb = np.stack([r, g, b], axis=-1)
    # Percentile stretch per channel
    for c in range(3):
        ch = rgb[..., c]
        valid = ch[~np.isnan(ch)]
        if len(valid) == 0: continue
        p2, p98 = np.percentile(valid, [2, 98])
        if p98 <= p2: p98 = p2 + 1
        ch_norm = (ch - p2) / (p98 - p2)
        rgb[..., c] = ch_norm
    rgb = np.clip(np.nan_to_num(rgb, nan=0.06), 0, 1)
    return rgb

def make_ndvi(npz, nir_k, red_k):
    nir, red = safe_band(npz, nir_k), safe_band(npz, red_k)
    if nir is None or red is None: return None
    d = nir + red
    d[d == 0] = 1e-10
    ndvi = (nir - red) / d
    return ndvi


# ════════════ 1. S2 FALSE COLOR ════════════
print("Generating S2 false-color...")
fig, axes = plt.subplots(2, 5, figsize=(18, 7.5), facecolor='#0a0e1a')
fig.suptitle('Sentinel-2 · False-Color (NIR-Red-Green) · SICKLE Dataset', 
             color='#e2e8f0', fontsize=15, fontweight='bold', y=0.99)
for col, pid in enumerate(PLOT_IDS):
    frames = load_npz("S2", pid)
    for row, idx in enumerate([0, min(2, max(0,len(frames)-1))]):
        ax = axes[row, col]; ax.set_facecolor('#0f1628'); ax.axis('off')
        if idx < len(frames):
            date, npz = frames[idx]
            rgb = make_rgb(npz, 'B8', 'B4', 'B3')  # NIR=R, Red=G, Green=B
            if rgb is not None:
                ax.imshow(rgb, interpolation='nearest', aspect='equal')
                ax.set_title(f'Plot {pid} · {date}', color='#94a3b8', fontsize=9, pad=3)
axes[0,0].set_ylabel('Time Step 1', color='#94a3b8', fontsize=10)
axes[1,0].set_ylabel('Time Step 2', color='#94a3b8', fontsize=10)
plt.tight_layout(rect=[0, 0, 1, 0.96])
plt.savefig(OUT / 'sat_s2_falsecolor.png', dpi=150, facecolor='#0a0e1a', bbox_inches='tight')
plt.close(); print("  ✓ S2 false-color")

# ════════════ 2. NDVI HEATMAPS ════════════
print("Generating NDVI heatmaps...")
fig, axes = plt.subplots(2, 5, figsize=(18, 8), facecolor='#0a0e1a')
fig.suptitle('NDVI Vegetation Index · Crop Phenology from Sentinel-2', 
             color='#e2e8f0', fontsize=15, fontweight='bold', y=0.99)
for col, pid in enumerate(PLOT_IDS):
    frames = load_npz("S2", pid)
    for row, idx in enumerate([0, min(3, max(0,len(frames)-1))]):
        ax = axes[row, col]; ax.set_facecolor('#0f1628'); ax.axis('off')
        if idx < len(frames):
            date, npz = frames[idx]
            ndvi = make_ndvi(npz, 'B8', 'B4')
            if ndvi is not None:
                ax.imshow(ndvi, cmap='RdYlGn', vmin=-0.2, vmax=0.9, interpolation='nearest')
                ax.set_title(f'Plot {pid} · {date}', color='#94a3b8', fontsize=9, pad=3)
cbar = fig.colorbar(plt.cm.ScalarMappable(norm=plt.Normalize(-0.2, 0.9), cmap='RdYlGn'),
                    ax=axes, orientation='horizontal', fraction=0.04, pad=0.08, aspect=40)
cbar.set_label('NDVI  (Red = Bare Soil | Green = Healthy Vegetation)', color='#94a3b8', fontsize=10)
cbar.ax.tick_params(colors='#94a3b8', labelsize=8)
plt.tight_layout(rect=[0, 0.06, 1, 0.96])
plt.savefig(OUT / 'sat_ndvi_heatmap.png', dpi=150, facecolor='#0a0e1a', bbox_inches='tight')
plt.close(); print("  ✓ NDVI heatmaps")

# ════════════ 3. S1 SAR ════════════
print("Generating S1 SAR...")
fig, axes = plt.subplots(2, 5, figsize=(18, 7.5), facecolor='#0a0e1a')
fig.suptitle('Sentinel-1 · SAR Radar (VV Polarization) · Cloud-Free Monitoring', 
             color='#e2e8f0', fontsize=15, fontweight='bold', y=0.99)
for col, pid in enumerate(PLOT_IDS):
    frames = load_npz("S1", pid)
    for row, idx in enumerate([0, min(2, max(0,len(frames)-1))]):
        ax = axes[row, col]; ax.set_facecolor('#0f1628'); ax.axis('off')
        if idx < len(frames):
            date, npz = frames[idx]
            vv = safe_band(npz, 'VV')
            if vv is not None:
                p5, p95 = np.nanpercentile(vv, [5, 95])
                ax.imshow(vv, cmap='magma', vmin=p5, vmax=p95, interpolation='nearest')
                ax.set_title(f'Plot {pid} · {date}', color='#94a3b8', fontsize=9, pad=3)
plt.tight_layout(rect=[0, 0, 1, 0.96])
plt.savefig(OUT / 'sat_s1_sar.png', dpi=150, facecolor='#0a0e1a', bbox_inches='tight')
plt.close(); print("  ✓ S1 SAR")

# ════════════ 4. L8 NATURAL COLOR + THERMAL ════════════
print("Generating L8 imagery...")
fig, axes = plt.subplots(2, 5, figsize=(18, 7.5), facecolor='#0a0e1a')
fig.suptitle('Landsat-8 · Natural Color (top) & Thermal (bottom) · SICKLE Dataset', 
             color='#e2e8f0', fontsize=15, fontweight='bold', y=0.99)
for col, pid in enumerate(PLOT_IDS):
    frames = load_npz("L8", pid)
    for row in range(2):
        ax = axes[row, col]; ax.set_facecolor('#0f1628'); ax.axis('off')
        idx = 0 if row == 0 else min(1, max(0, len(frames)-1))
        if idx < len(frames):
            date, npz = frames[idx]
            if row == 0:
                rgb = make_rgb(npz, 'SR_B4', 'SR_B3', 'SR_B2')
                if rgb is not None:
                    ax.imshow(rgb, interpolation='nearest')
                    ax.set_title(f'P{pid} RGB · {date}', color='#94a3b8', fontsize=8, pad=3)
            else:
                th = safe_band(npz, 'ST_B10')
                if th is None: th = safe_band(npz, 'T_EMIS')
                if th is not None:
                    p5, p95 = np.nanpercentile(th, [5, 95])
                    ax.imshow(th, cmap='inferno', vmin=p5, vmax=p95, interpolation='nearest')
                    ax.set_title(f'P{pid} Thermal · {date}', color='#94a3b8', fontsize=8, pad=3)
plt.tight_layout(rect=[0, 0, 1, 0.96])
plt.savefig(OUT / 'sat_l8_optical.png', dpi=150, facecolor='#0a0e1a', bbox_inches='tight')
plt.close(); print("  ✓ L8 optical/thermal")

print("\n🎉 All satellite images regenerated!")
