---
# Leave the homepage title empty to use the site title
title: Shengyuan's Website
date: 2022-10-24
type: landing

sections:
  - block: subspaces
    id: home
    content:
      username: admin
      subtitle: Shared subspaces across the brain
      description: >-
        Animation of six brain regions. Pairs of regions feed small planes, the private shared subspaces.
        All regions feed one large plane, the global shared subspace.
      links:
        - {name: About, url: '#about'}
        - {name: Projects, url: '#projects'}
        - {name: Topics, url: '#topics'}
        - {name: Contact, url: '#contact'}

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

  - block: experience
    id: experience
    content:
      title: Experience
      # Date format for experience
      #   Refer to https://wowchemy.com/docs/customization/#date-format
      date_format: Jan 2006
      # Experiences.
      #   Add/remove as many `experience` items below as you like.
      #   Required fields are `title`, `company`, and `date_start`.
      #   Leave `date_end` empty if it's your current employer.
      #   Begin multi-line descriptions with YAML's `|2-` multi-line prefix.
      items:

        - title: PhD Student
          company: Charité – Universitätsmedizin Berlin
          company_url: 'https://www.charite.de/en/'
          location: Berlin, Germany
          date_start: '2024-09-01'
          description: |2-
              * **Supervisors:** Prof. Andrea Kühn, Dr. Yangfan Peng
              * **Collaborator:** Prof. Andrew Sharott, University of Oxford
              * **Research Focus:** Population dynamics underlying goal-directed movement.

        - title: Master of Research
          company: Imperial College London
          company_url: 'https://www.imperial.ac.uk/neurotechnology/'
          company_logo: imperial
          location: London, United Kingdom
          date_start: '2023-09-30'
          date_end: '2024-09-30'
          description: |2-
              * **Major:** Neurotechnology
              * **Academic Supervisor:** Dr. Simon Schultz
              * **Relevant Projects:** Graph-theoretic analysis of memory encoding and recall with application to dementia.
              * **Grade:** Distinction
    
        - title: Research Assistant
          company: Southern University of Science and Technology
          company_url: 'https://www.sustech.edu.cn'
          company_logo: sustech
          location: Shenzhen, China
          date_start: '2022-02-09'
          date_end: '2023-09-15'
          description: |2-
              * **Supervisor:** Dr. Quanying Liu
              * **Research Focus:** Finding effective connectivity in the non-linear information flow of asynchronous fMRI data, Analyzing brain heterogenous development to detect functional emergence in preterms and terms

        - title: Undergraduate Research Assistant
          company: Chinese Academy of Sciences - Shenzhen Institute of Advanced Technology
          company_url: 'http://english.siat.cas.cn/'
          company_logo: SIAT
          location: Shenzhen, China
          date_start: '2022-08-30'
          date_end: '2023-01-20'
          description: |2-
              * **Supervisor:** Dr. Pengfei Wei
              * **Research Focus:** Inferring the relationship between neural activity and episodic behavior under the influence of sepsis.
        - title: Undergraduate Research Assistant
          company: Lehigh university
          company_url: 'http://yuzhangresearch.weebly.com/'
          company_logo: Lehigh
          location: Bethlehem, PA, United States
          date_start: '2021-03-10'
          date_end: '2021-08-10'
          description: |2-
              * **Supervisor:** Dr. Yu Zhang
              * **Research Focus:** Implementation of brain-computer interface algorithm with different distraction paradigms
        - title: Undergraduate
          company: Shandong university
          company_url: 'https://brain.sdu.edu.cn/en/About/Introduction.htm'
          company_logo: sdu
          location: Jinan, Shandong, China
          date_start: '2018-09-10'
          date_end: '2022-06-10'
          description: |2-
              * **Major:** Electrical and Information Engineering, Innovation Key Class
              * **Academic Supervisor:** Dr. Qiang Wu
              * **GPA:** 87/100
              * Designed a graph convolutional neural network with the self-attention mechanism for graph feature analysis
              * Outstanding bachelor thesis (top 1%)
    design:
      columns: '1'

  - block: markdown
    id: gallery
    content:
      title: Gallery
      subtitle: ''
      text: |-
        {{< gallery album="my_album" >}}
    design:
      columns: '1'

  - block: contact
    id: contact
    content:
      title: Contact
      subtitle:
      text: |-
      # Contact (add or remove contact options as necessary)
      appointment_url: 'https://calendly.com/shengyuan'
      # coordinates:
        # latitude: '51.4988'
        # longitude: '-0.176894'
      # Automatically link email and phone or display as text?
      autolink: false
    design:
      columns: '1'

  - block: visitor_map
    id: visitors
    content:
      title: Visitors
      key: iC3W4SSDcIC-R5ZF4CuhYA1K_Kn1hVT5x6xTmu0FR2o
---
