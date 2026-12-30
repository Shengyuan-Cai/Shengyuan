---
title: "Mapping effective connectivity by virtually perturbing a surrogate brain"
authors:
- Zixiang Luo
- Kaining Peng
- Zhichao Liang
- Shengyuan Cai
- Chenyu Xu
- Dan Li
- Yu Hu
- Changsong Zhou
- Quanying Liu

date: "2025-04-22T00:00:00Z"
doi: "10.1038/s41592-025-02654-x"
url_pdf: https://arxiv.org/pdf/2301.00148

# 2 = Journal article
publication_types: ["article-journal"]
publication: "*Nature Methods, 22*(6), 1376-1385"

# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "How does activity in one brain region influence all the others? We train an artificial network to behave like the brain, then nudge the network instead of the brain."
framework:
- gif: npi_train
  title: "Train a surrogate brain"
  text: "A neural network reads the last three steps of brain activity from 360 regions and predicts the next one. The gap between prediction and recording trains it, until its regions move together just as they do in the real brain."
- gif: npi_perturb
  title: "Nudge it, region by region"
  text: "We run the trained network twice, once with a small push to one region and once without. The difference shows which regions it excites or inhibits. Repeating this for every region gives a map of influence across the whole brain."

tags:
- Neuroscience
- Effective connectivity
- Representation learning
featured: false

venue: "Nature Methods"
# Card in the homepage Projects section (layouts/partials/blocks/projects.html)
figure:
  file: figure.png
  focus_x: 79.8
  focus_y: 100.0
  zoom: 4.0
  credit: "Fig. 1, [preprint](https://arxiv.org/abs/2301.00148), CC BY-NC-SA 4.0"
---
