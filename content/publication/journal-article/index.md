---
title: "Motor imagery decoding in the presence of distraction using graph
sequence neural networks"
authors:
- Shengyuan Cai
- Haoran Li
- Qiang Wu
- Ju Liu
- Yu Zhang

date: "2022-06-10T00:00:00Z"
doi: "10.1109/TNSRE.2022.3183023"

# Schedule page publish date (NOT publication's date).
publishDate: "2022-06-10T00:00:00Z"

# Publication type.
# Legend: 0 = Uncategorized; 1 = Conference paper; 2 = Journal article;
# 3 = Preprint / Working Paper; 4 = Report; 5 = Book; 6 = Book section;
# 7 = Thesis; 8 = Patent
publication_types: ["article-journal"]

# Publication name and optional abbreviated publication name.
publication: "*IEEE Transactions on Neural Systems and Rehabilitation Engineering, 30*(1716-1726)"
publication_short: ""

# Summary page: one sentence, then the framework GIFs (drawn by scripts/summary-gifs)
summary: "Can we tell which hand someone imagines moving, even while they are distracted? We treat the EEG channels as a graph and let the network choose the channels that matter."
framework:
- gif: gsnn_graph
  title: "Turn EEG into a brain graph"
  text: "Each of the 63 channels becomes a node described by 128 numbers. The distance q between two electrodes sets the strength of their link, so the network knows the shape of the head from the start."
- gif: gsnn_decode
  title: "Keep the key channels, then decide"
  text: "Each electrode mixes its signal with its neighbours, and attention keeps the most informative ones to decide between left and right hand. A second branch pushes the network to ignore differences between training data and new data. It still works when people are distracted."


tags:
- Representation learning
featured: false

# links:
# - name: ""
#   url: ""
url_pdf: https://ieeexplore.ieee.org/stamp/stamp.jsp?tp=&arnumber=9795322


# Featured image
# To use, add an image named `featured.jpg/png` to your page's folder. 
image:
  filename: uploads/paper1.png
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

venue: "IEEE Transactions on Neural Systems and Rehabilitation Engineering"
# Card in the homepage Projects section (layouts/partials/blocks/projects.html)
figure:
  file: featured.png
  focus_x: 43.0
  focus_y: -3.1
  zoom: 2.3
  credit: "Model figure, CC BY 4.0"
---

