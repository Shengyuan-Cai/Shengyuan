---
# Leave the homepage title empty to use the site title
title: Shengyuan's Website
date: 2022-10-24
type: landing

sections:
  - block: opening
    id: home
    content:
      username: admin
      position: PhD student at [Charité – Universitätsmedizin Berlin](https://www.charite.de/en/)
      description: >-
        Animation of a transparent mouse brain with three highlighted regions. The regions move apart,
        show activity of their own, and then the activity they share.

  - block: about.biography
    id: about
    content:
      title: About me
      # Choose a user profile to display (a folder name within `content/authors/`)
      username: admin

  - block: collection
    id: news
    content:
      title: News
      filters:
        folders:
          - news
      text: |-
        23-12-2026 | Our paper on the [cost–efficiency trade-off in brain-wide communication](https://doi.org/10.1073/pnas.2612026123) is out in PNAS.

        18-12-2026 | Our paper on [spinal cord coding of sensation in freely moving mice](https://doi.org/10.1186/s10194-026-02483-z) is out in The Journal of Headache and Pain.

        07-2026 | I presented a poster at the FENS Forum 2026, Barcelona.

        22-04-2025 | Our paper on [mapping effective connectivity with a surrogate brain](https://doi.org/10.1038/s41592-025-02654-x) is out in Nature Methods.

        09-2024 | I started my PhD at Charité – Universitätsmedizin Berlin.

        <details><summary>Earlier news</summary>

        12-07-2024 | Project: [Matching_graphs_spatial_constraints](https://www.logml.ai/projects/Anna-Calissano.html). LOGML Summer School, London Geometry and Machine Learning
    
        28-06-2024 | I presented my [poster](uploads/Shengyuan%20Poster.pdf) at the neurotechnology symposium, Imperial College London.
    
        10-09-2021 | I received financial support from [National Training Programs of Innovation and Entrepreneurship](http://gjcxcy.bjtu.edu.cn/NewLXItemListForStudentDetail.aspx?ItemNo=862572&year=2021&type=student&IsLXItem=0/), which inspired me to continue to carry out my research!
    
        11-07-2021 | I attended [Neuromatch](https://portal.neuromatchacademy.org/certificate/85beff50-f5f0-477a-ab22-ab3fd0b57288), very happy to learn computational neuroscience with my friends!
    
        02-07-2020 | I attended the summer semester of [Peking University](https://www.oir.pku.edu.cn/summerschool/) and learned FPGA design based on the RISC-V framework.

        </details>

    design:
      columns: '1'

  - block: projects
    id: projects
    content:
      title: Projects

  - block: brain_cloud
    id: topics
    content:
      title: Topics

  - block: pathway
    id: experience
    content:
      title: Experience
      # The path on the map follows this order. lon and lat place the stop on the map, bow bends the line that leads to it.
      items:
        - years: 2018 – 2022
          place: Qingdao, China
          lon: 120.4
          lat: 36.1
          company: Shandong University
          role: BSc, Electrical and Information Engineering
          people: Dr. Qiang Wu
          focus: Graph convolutional networks with self-attention for graph feature analysis. Outstanding bachelor thesis (top 1%).
        - years: 2022 – 2023
          place: Shenzhen, China
          lon: 114.0
          lat: 22.6
          bow: 0
          company: SUSTech
          role: Research assistant
          people: Dr. Quanying Liu
          focus: Effective connectivity from fMRI, and brain development in preterm and term infants.
        - years: 2022 – 2023
          place: Shenzhen, China
          lon: 114.0
          lat: 22.6
          company: Chinese Academy of Sciences, SIAT
          role: Undergraduate research assistant
          people: Dr. Pengfei Wei
          focus: Relationship between neural activity and episodic behaviour under the influence of sepsis.
        - years: 2021
          place: Remote · Bethlehem, PA, USA
          lon: -75.4
          lat: 40.6
          bow: -110
          company: Lehigh University
          role: Undergraduate research assistant
          people: Dr. Yu Zhang
          focus: Brain–computer interface algorithms under different distraction paradigms.
        - years: 2023 – 2024
          place: London, UK
          lon: -0.2
          lat: 51.5
          bow: 45
          company: Imperial College London
          role: MRes Neurotechnology, Distinction
          people: Dr. Simon Schultz
          focus: Graph-theoretic analysis of memory encoding and recall, with application to dementia.
        - years: 2024 – present
          place: Berlin, Germany
          lon: 13.4
          lat: 52.5
          bow: 26
          company: Charité – Universitätsmedizin Berlin
          role: PhD student
          people: Prof. Andrea Kühn, Dr. Yangfan Peng
          focus: Population dynamics underlying goal-directed movement, in collaboration with Prof. Andrew Sharott, University of Oxford.

  - block: rolling_gallery
    id: gallery
    content:
      title: Gallery
      # Shows every photo in assets/media/albums/my_album. To add a photo, put it in that folder.
      album: my_album
      # Optional: a short caption per file
      captions:
        dji_mimo_20231219_171812_20231219171812_1703063730146_photo.JPG: COSYNE, Portugal · 2024
        graduation1.jpg: Graduation, Qingdao · 2022
        IMG_0649.JPG: Brussels · 2025
    design:
      columns: '1'

  - block: visitor_map
    id: visitors
    content:
      title: Visitors
      key: iC3W4SSDcIC-R5ZF4CuhYA1K_Kn1hVT5x6xTmu0FR2o
---
