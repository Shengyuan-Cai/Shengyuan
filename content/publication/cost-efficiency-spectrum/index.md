---
title: "A continuous cost–efficiency trade-off spectrum governs brain-wide communication and cognitive reconfiguration"
authors:
- Kaining Peng
- Zixiang Luo
- Zhu Zhuo
- Shengyuan Cai
- Yinuo Zhang
- Quanying Liu

date: "2026-12-23T00:00:00Z"
doi: "10.1073/pnas.2612026123"
url_pdf: /papers/peng-2026-cost-efficiency-spectrum-preprint.pdf

# 2 = Journal article
publication_types: ["article-journal"]
publication: "*Proceedings of the National Academy of Sciences, 123*(52), e2612026123"

# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "Long-range connections help the brain communicate efficiently, but they are costly. We show that brain networks sit on a continuous spectrum between the two, and that thinking moves them along it."
framework:
- gif: ce_model
  title: "Connect regions, but charge for distance"
  text: "The model learns the connections W that best predict the next moment of brain activity, and pays more for long connections. One setting, λ, decides how much distance counts: at 0.1 many long links survive, at 0.9 mostly short ones do."
- gif: ce_spectrum
  title: "One setting, a whole spectrum"
  text: "Raising λ removes long links, so cost falls, but signals then need more steps to cross the brain. The resting brain sits near λ = 0.7. A demanding task moves healthy brains towards higher cost and efficiency; in depression, the shift is smaller."

tags:
- Neuroscience
- Effective connectivity
featured: false

venue: "PNAS"
# Card in the homepage Projects section (layouts/partials/blocks/projects.html)
figure:
  file: figure.png
  focus_x: 102.1
  focus_y: 7.4
  zoom: 3.4
  credit: "Fig. 1, [preprint](https://doi.org/10.65215/ltspreprints.2026.02.02.000118), CC BY-NC 4.0"
---
