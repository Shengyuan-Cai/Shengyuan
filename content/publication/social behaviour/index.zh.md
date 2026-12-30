---
title: 基于少样本学习框架的多动物三维社会姿态估计、识别与行为嵌入
title_original: Multi-animal 3D social pose estimation, identification and behaviour embedding with a few-shot learning framework
authors:
- Yaning Han
- Ke Chen
- Yunke Wang
- Wenhao Liu
- Zhouwei Wang
- Xiaojing Wang
- Chuanliang Han
- Jiahui Liao
- Kang Huang
- Shengyuan Cai
- Yiting Huang
- Nan Wang
- Jinxiu Li
- Yangwangzi Song
- Jing Li
- Guo-Dong Wang
- Liping Wang
- Yaping Zhang
- Pengfei Wei
date: '2024-01-08T00:00:00Z'
doi: 10.1038/s42256-023-00776-5
publishDate: '2024-01-08T00:00:00Z'
publication_types:
- article-journal
publication: '*Nature Machine Intelligence*(48-61)'
# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "社会行为图谱（SBeA）只需少量标注帧，就能把动物互动的视频变成一张社会行为地图。"
framework:
- gif: sbea_track
  title: "从少量标注到三维姿态"
  text: "将几百帧标注了轮廓的图像与空场地和真实运动轨迹混合，生成大量自带标注的新场景。训练好的网络在四个相机视角中找到每只动物，并合成为三维姿态。它从每只动物单独活动的视频中学会辨认身份。"
- gif: sbea_atlas
  title: "绘制社会行为图谱"
  text: "三维运动被分解为位移、身体动作和距离。相似的片段被切分成短小的行为模块，并在没有标签的情况下排布到图谱上。该图谱能够区分携带自闭症相关突变的小鼠与其他小鼠。"
tags:
- 表征学习
- 神经科学
- 神经行为学
featured: false
url_pdf: https://www.nature.com/articles/s42256-023-00776-5.pdf
image:
  filename: uploads/paper2.png
  focal_point: Smart
  preview_only: true
venue: Nature Machine Intelligence
figure:
  file: featured.png
  focus_x: 71.0
  focus_y: 84.6
  zoom: 3.8
  credit: 图 1，CC BY 4.0
---
