// Edit this file to change what the home page says about you.

export const site = {
  name: 'Xiaxuan Gao',
  firstName: 'Xiaxuan',
  title: 'Xiaxuan Gao',
  description: 'Xiaxuan Gao writes about machine learning infrastructure (inference, training, and RL systems) and the distributed systems underneath.',
  // Shown under "Hey, I'm …" on the home page.
  intro: {
    en: 'I’m a software engineer working on machine learning infrastructure: inference, training, and reinforcement learning systems, and the distributed systems they run on. Lately I’ve been adding FlowGRPO training for Cosmos3 to verl-omni. I write here about what I build and what I learn.',
    zh: '我是一名软件工程师，做机器学习基础设施：推理、训练和强化学习系统，以及它们底下的分布式系统。最近在给 verl-omni 加 Cosmos3 的 FlowGRPO 训练。我在这里写自己做的东西和学到的东西。',
  },
  // Put a square photo at public/avatar.jpg and set this to '/avatar.jpg'.
  avatar: '',
  links: [
    { label: 'GitHub', href: 'https://github.com/MarkGaox', icon: 'github' },
    { label: 'X', href: 'https://x.com/XiaxuanG', icon: 'x' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/xiaxuan-gao-2069a4194/', icon: 'linkedin' },
    { label: 'RSS', href: '/rss.xml', hrefZh: '/rss-zh.xml', icon: 'rss' },
  ],
  projects: [
    { name: 'verl-omni', blurb: {
      en: 'A multimodal RL training framework for diffusion and omni models. I added FlowGRPO training for Cosmos3: the rollout and training adapters, FSDP mixed-precision fixes, and image and video recipes for the 4B and 16B models.',
      zh: '面向扩散模型和全模态模型的强化学习训练框架。我加入了 Cosmos3 的 FlowGRPO 训练：rollout 与训练适配器、FSDP 混合精度修复，以及 4B 和 16B 模型的图像、视频训练配方。',
    }, href: 'https://github.com/verl-project/verl-omni' },
    { name: 'SGLang', blurb: {
      en: 'A serving framework for large language and multimodal models. I have refactors in review that replace hardcoded model checks in its multimodal generation runtime with capability hooks.',
      zh: '大语言模型和多模态模型的推理服务框架。我提交了重构（review 中），把多模态生成运行时里写死的模型判断换成能力钩子。',
    }, href: 'https://github.com/sgl-project/sglang' },
    { name: 'Apache Helix', blurb: {
      en: 'A cluster management framework for partitioned, replicated distributed systems. I contributed on-demand rebalance, zone-aware stoppable checks, and virtual topology assignment.',
      zh: '面向分区、多副本分布式系统的集群管理框架。我贡献了按需 rebalance、感知可用区的 stoppable 检查，以及虚拟拓扑分配。',
    }, href: 'https://github.com/apache/helix' },
  ],
  stack: ['Python', 'PyTorch', 'FSDP2', 'LoRA', 'Diffusers', 'vLLM-Omni', 'SGLang', 'Java', 'Rust', 'C++', 'CUDA', 'Metal', 'Kubernetes', 'DPDK'],
};


// Author-only comments are committed to this repo and branch from the in-page comment box.
// Pushing to the branch redeploys the site, so a new comment goes live in about a minute.
export const commentsRepo = { repo: 'MarkGaox/personal-site', branch: 'main', dir: 'src/content/comments' };
