# Renders fig-10-1-test-outcomes.png (run from figures/ieee/): python src/fig-10-1-test-outcomes.py
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
plt.rcParams.update({"font.family": "serif", "font.serif": ["Times New Roman", "DejaVu Serif"], "font.size": 9})
labels = ["Passed", "Skipped\n(needs live DB)", "Failed"]
vals = [924, 41, 0]
total = 965
fig, ax = plt.subplots(figsize=(3.5, 4.2), dpi=400)
bars = ax.bar(labels, vals, color=["#3a3a3a", "#9a9a9a", "#ffffff"], edgecolor="black", linewidth=0.8, width=0.6)
for b, v in zip(bars, vals):
    ax.annotate(f"{v}\n({v / total * 100:.2f} %)", (b.get_x() + b.get_width() / 2, v), xytext=(0, 3),
                textcoords="offset points", ha="center", va="bottom", fontsize=8.5)
ax.set_ylim(0, 1080)
ax.set_ylabel("Number of test cases")
ax.spines[["top", "right"]].set_visible(False)
ax.set_title("Automated test outcomes (n = 965)", fontsize=9.5)
ax.yaxis.grid(True, linestyle=":", linewidth=0.5, color="#999999")
ax.set_axisbelow(True)
fig.tight_layout()
fig.savefig("fig-10-1-test-outcomes.png", facecolor="white")
