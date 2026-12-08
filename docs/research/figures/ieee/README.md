# IEEE two-column figure set

Portrait versions of every figure in [../../README.md](../../README.md), sized for
a single column of an IEEE two-column paper (column width 3.5 in / 8.89 cm).
The landscape set in [`../`](..) is for the presentation.

**How these differ from the slide figures**

- Laid out top-to-bottom with shortened labels, so each fits one column.
- Black-and-white `neutral` theme in a Times-style serif font, matching IEEE body text and printing cleanly in greyscale.
- DFD processes drawn as rounded rectangles and data stores as double-barred boxes ([[D1 …]]) in Gane–Sarson style, instead of circles. Mention this notation in the paper's architecture section.
- The test-outcome figure is a greyscale bar chart with counts and percentages instead of a pie chart.
- Rendered at 4× scale: 256 DPI or more at the recommended width, 360 DPI or more for most figures.

## Recommended insertion size

Insert each figure with `\includegraphics[width=<width>]{…}` (LaTeX) or at this
width in Word. With these widths, text prints at about 8 pt or larger and no
figure is taller than about 8.5 in.

**TABLE F.1 — Print sizes**

| File | Figure | Width | Printed height | Smallest text |
|---|---|---|---|---|
| `fig-8-1-layered-architecture.png` | Fig. 8.1 | 3.5 in (`\columnwidth`) | 4.4 in | 8.7 pt |
| `fig-8-2-deployment.png` | Fig. 8.2 | 3.5 in | 3.4 in | 8.0 pt |
| `fig-8-3-dfd-level-0.png` | Fig. 8.3 | 3.5 in | 3.0 in | 7.6 pt |
| `fig-8-4-dfd-level-1.png` | Fig. 8.4 | 3.5 in | 4.5 in | 9.0 pt |
| `fig-8-5-dfd-level-2-inbound.png` | Fig. 8.5 | 3.5 in | 5.4 in | 8.8 pt |
| `fig-8-6-dfd-level-2-campaign.png` | Fig. 8.6 | 2.5 in | 5.8 in | 8.5 pt |
| `fig-9-1-login-token-refresh.png` | Fig. 9.1 | 3.0 in | 5.4 in | 8.9 pt |
| `fig-9-2-inbound-automation-chain.png` | Fig. 9.2 | 3.5 in | 8.1 in | 7.8 pt |
| `fig-9-3-campaign-lifecycle.png` | Fig. 9.3 | 3.5 in | 3.8 in | 8.6 pt |
| `fig-9-4-workflow-run.png` | Fig. 9.4 | 3.5 in | 5.4 in | 8.6 pt |
| `fig-9-5-ai-agent-pipeline.png` | Fig. 9.5 | 2.2 in | 5.6 in | 9.1 pt |
| `fig-9-6-public-api-request.png` | Fig. 9.6 | 3.5 in | 4.0 in | 8.2 pt |
| `fig-10-1-test-outcomes.png` | Fig. 10.1 | 3.5 in | 4.2 in | 8.5 pt |
| `fig-11-1-development-model.png` | Fig. 11.1 | 2.0 in | 2.5 in | 9.7 pt |

Fig. 9.2 is the tallest figure at nearly a full column. If space is tight,
it is the best candidate to drop from the article, since it stays in the report
and the PPT.

**Caption style (IEEE).** Put the caption *below* each figure:
`Fig. 3. DFD Level 1 of the Inboxly platform.` Renumber the figures in order of
appearance in the article: the 8.x/9.x numbers above follow the report's
section numbering.

## Regenerating

The sources are in [`src/`](src). For a Mermaid figure, run this from `figures/ieee/`:

```bash
npx -y @mermaid-js/mermaid-cli@11.4.2 -i src/fig-8-4-dfd-level-1.mmd -o fig-8-4-dfd-level-1.png -c src/config.json -b white -w 3000 -s 4
```

For the chart:

```bash
python src/fig-10-1-test-outcomes.py
```
