---
title: "Multi-animal 3D social pose estimation, identification and behaviour embedding with a few-shot learning framework
"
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

date: "2024-01-08T00:00:00Z"
doi: "10.1038/s42256-023-00776-5"

# Schedule page publish date (NOT publication's date).
publishDate: "2024-01-08T00:00:00Z"

# Publication type.
# Legend: 0 = Uncategorized; 1 = Conference paper; 2 = Journal article;
# 3 = Preprint / Working Paper; 4 = Report; 5 = Book; 6 = Book section;
# 7 = Thesis; 8 = Patent
publication_types: ["article-journal"]

# Publication name and optional abbreviated publication name.
publication: "*Nature Machine Intelligence*(48-61)"
publication_short: ""

# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "Social Behavior Atlas (SBeA) turns videos of animals interacting into a map of their social behaviour, using only a small number of labelled frames."
framework:
- gif: sbea_track
  title: "From a few labels to 3D poses"
  text: "A few hundred outlined frames are mixed with empty arenas and real walking paths, which gives many new labelled scenes. The trained network then finds each animal in four camera views and combines them into 3D poses. It learns who is who from videos of each animal alone."
- gif: sbea_atlas
  title: "Map social behaviour"
  text: "The 3D motion is split into locomotion, body movement and distance. Moments that look alike are cut into short modules and placed on a map, without any labels. The map separates mice with an autism-related mutation from other mice."


tags:
- Representation learning
- Neuroscience
- Neurobehaviour
featured: false


#links:
#- name: 

#   url: ""
url_pdf: https://www.nature.com/articles/s42256-023-00776-5.pdf


# Featured image
# To use, add an image named `featured.jpg/png` to your page's folder. 
image:
  filename: uploads/paper2.png
  focal_point: Smart
  preview_only: true

# Associated Projects (optional).
#   Associate this publication with one or more of your projects.
#   Simply enter your project's folder or file name without extension.
#   E.g. `internal-project` references `content/project/internal-project/index.md`.
#   Otherwise, set `projects: []`.
projects: []

# Slides (optional).
#   Associate this publication with Markdown slides.
#   Simply enter your slide deck's filename without extension.
#   E.g. `slides: "example"` references `content/slides/example/index.md`.
#   Otherwise, set `slides: ""`.
slides: example

venue: "Nature Machine Intelligence"
# Card in the homepage Projects section (layouts/partials/blocks/projects.html)
figure:
  file: featured.png
  focus_x: 71.0
  focus_y: 84.6
  zoom: 3.8
  credit: "Fig. 1, CC BY 4.0"
---

