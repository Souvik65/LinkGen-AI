export interface LinkedInPost {
  variantLabel?: string;
  body: string;
  hashtags: string[];
  groundingUrls?: Array<{ title: string; uri: string }>;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface ImageConcept {
  id: string;
  title: string;
  description: string;
  visualPrompt: string;
}