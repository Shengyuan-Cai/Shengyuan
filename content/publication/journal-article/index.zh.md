---
title: 基于图序列神经网络的干扰环境下运动想象解码
title_original: Motor imagery decoding in the presence of distraction using graph sequence neural networks
authors:
- Shengyuan Cai
- Haoran Li
- Qiang Wu
- Ju Liu
- Yu Zhang
date: '2022-06-10T00:00:00Z'
doi: 10.1109/TNSRE.2022.3183023
publishDate: '2022-06-10T00:00:00Z'
publication_types:
- article-journal
publication: '*IEEE Transactions on Neural Systems and Rehabilitation Engineering, 30*(1716-1726)'
# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "即使受到干扰，我们能否判断一个人在想象移动哪只手？我们把 EEG 通道看作一张图，让网络自己选择重要的通道。"
framework:
- gif: gsnn_graph
  title: "把 EEG 变成脑图"
  text: "63 个通道各为一个节点，用 128 个数值描述。两个电极之间的距离 q 决定连接强度，因此网络从一开始就知道头部的形状。"
- gif: gsnn_decode
  title: "保留关键通道，再作判断"
  text: "每个电极先与邻近电极混合信号，注意力机制再保留信息量最大的电极，用来判断是左手还是右手。另一个分支促使网络忽略训练数据与新数据之间的差异。即使受试者受到干扰，网络依然有效。"
tags:
- 表征学习
featured: false
url_pdf: https://ieeexplore.ieee.org/stamp/stamp.jsp?tp=&arnumber=9795322
image:
  filename: uploads/paper1.png
  focal_point: Smart
  preview_only: true
venue: IEEE Transactions on Neural Systems and Rehabilitation Engineering
figure:
  file: featured.png
  focus_x: 43.0
  focus_y: -3.1
  zoom: 2.3
  credit: 模型图，CC BY 4.0
---
