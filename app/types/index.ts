export interface Image {
  id: string;
  url: string;
  created_at: string;
  user_id: string;
  smile_count: number;
  is_nounish: boolean;
  isLoading?: boolean;
  smileScore?: number;
  hasWon?: boolean;
}

export interface ImageGridProps {
  images: Image[];
  authenticated: boolean;
  userId?: string;
  onSmileBack: (imageId: string) => Promise<void>;
  onDelete: (imageId: string) => Promise<void>;
  shimmerStyle?: string;
} 