// Every topic a post can be tagged with. A tag is a broad subject that several articles
// can share, not a detail of one article. The build fails on a tag that is not listed here.
export const TAGS = {
  'generative-models': { en: 'Generative models', zh: '生成模型' },
  multimodal: { en: 'Multimodal', zh: '多模态' },
  'ml-systems': { en: 'ML systems', zh: '机器学习系统' },
} as const;

export type Tag = keyof typeof TAGS;
export const TAG_IDS = Object.keys(TAGS) as [Tag, ...Tag[]];
