// Edit this file to change what the home page says about you.

export const site = {
  name: 'Xiaxuan Gao',
  firstName: 'Xiaxuan',
  title: 'Xiaxuan Gao',
  description: 'Xiaxuan Gao writes about machine learning infrastructure (inference, training, and RL systems) and the distributed systems underneath.',
  // Shown under "Hey, I'm …" on the home page.
  intro: 'I’m a software engineer working on machine learning infrastructure: inference, training, and reinforcement learning systems, and the distributed systems they run on. I write here about what I build and what I learn.',
  // Put a square photo at public/avatar.jpg and set this to '/avatar.jpg'.
  avatar: '',
  links: [
    { label: 'GitHub', href: 'https://github.com/MarkGaox', icon: 'github' },
    { label: 'X', href: 'https://x.com/XiaxuanG', icon: 'x' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/MarkGaox', icon: 'linkedin' },
    { label: 'RSS', href: '/rss.xml', icon: 'rss' },
  ],
  projects: [
    { name: 'verl-omni', blurb: 'A multimodal RL training framework for diffusion and omni models. I’m adding FlowGRPO training for Cosmos3.', href: 'https://github.com/verl-project/verl-omni' },
    { name: 'Apache Helix', blurb: 'A cluster management framework for partitioned, replicated distributed systems. I contributed on-demand rebalance, zone-aware stoppable checks, and virtual topology assignment.', href: 'https://github.com/apache/helix' },
    { name: 'vllm-metal', blurb: 'A community plugin that runs vLLM inference on Apple silicon through Metal.', href: 'https://github.com/MarkGaox/vllm-metal' },
    { name: 'Xline', blurb: 'A geo-distributed key-value store built on the CURP consensus protocol.', href: 'https://github.com/MarkGaox/Xline' },
  ],
  stack: ['Python', 'Rust', 'C++', 'Java', 'PyTorch', 'CUDA', 'Metal', 'Kubernetes', 'DPDK'],
};


// Author-only comments are committed to this repo and branch from the in-page comment box.
// Pushing to the branch redeploys the site, so a new comment goes live in about a minute.
export const commentsRepo = { repo: 'MarkGaox/personal-site', branch: 'main', dir: 'src/content/comments' };
