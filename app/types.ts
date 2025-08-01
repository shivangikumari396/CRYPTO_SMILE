export interface BaseImage {
  id: string;
  url: string;
  created_at: string;
  smile_count: number;
  smile_score?: number;
  hasWon?: boolean;
  is_nounish: boolean;
  user_id: string;
}

export interface LoadedImage extends BaseImage {
  smile_score: number | undefined;
}

export interface Image extends BaseImage {
  timestamp: string;
  isLoading: boolean;
  smileCount: number;
  smileScore: number | undefined;
  hasWon: boolean | undefined;
  isNounish: boolean;
}

export interface ImageGridProps {
  images: Image[];
  authenticated: boolean;
  userId?: string;
  onSmileBack: (imageId: string) => Promise<void>;
  onDelete: (imageId: string) => Promise<void>;
  shimmerStyle: string;
} 