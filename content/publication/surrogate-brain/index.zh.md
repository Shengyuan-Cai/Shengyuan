---
title: 通过虚拟扰动替代脑模型绘制有效连接图
title_original: Mapping effective connectivity by virtually perturbing a surrogate brain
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
date: '2025-04-22T00:00:00Z'
doi: 10.1038/s41592-025-02654-x
url_pdf: https://arxiv.org/pdf/2301.00148
publication_types:
- article-journal
publication: '*Nature Methods, 22*(6), 1376-1385'
# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "一个脑区的活动如何影响其他所有脑区？我们训练一个人工网络来模拟大脑，然后对这个网络（而不是真实的大脑）施加扰动。"
framework:
- gif: npi_train
  title: "训练替代脑"
  text: "神经网络读取 360 个脑区最近三个时刻的活动，并预测下一时刻。预测与记录之间的误差用来训练网络，直到它的各脑区像真实大脑一样协同活动。"
- gif: npi_perturb
  title: "逐个脑区施加扰动"
  text: "把训练好的网络运行两次：一次轻推某个脑区，一次不推。两次结果之差显示该脑区兴奋或抑制了哪些脑区。对每个脑区重复这一步，就得到全脑的影响图谱。"
tags:
- 神经科学
- 有效连接
- 表征学习
featured: false
venue: Nature Methods
figure:
  file: figure.png
  focus_x: 79.8
  focus_y: 100.0
  zoom: 4.0
  credit: 图 1，[预印本](https://arxiv.org/abs/2301.00148)，CC BY-NC-SA 4.0
---
