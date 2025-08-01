'use client';

import { Image } from '../types';
import { useState, useEffect } from 'react';
import { Smile, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ImageGridProps {
  images: Image[];
  authenticated: boolean;
  userId?: string;
  onSmileBack: (imageId: string) => Promise<void>;
  onDelete: (imageId: string) => Promise<void>;
  shimmerStyle: string;
}

export const ImageGrid: React.FC<ImageGridProps> = ({
  images,
  authenticated,
  userId,
  onSmileBack,
  onDelete,
  shimmerStyle
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
      {images.map((image) => (
        <div key={image.id} className="relative group">
          <img
            src={image.url}
            alt="Uploaded"
            className={`w-full h-64 object-cover rounded-lg ${image.isLoading ? shimmerStyle : ''}`}
          />
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-black bg-opacity-50 rounded-b-lg">
            <div className="flex justify-between items-center">
              <Button
                variant="outline"
                size="icon"
                onClick={() => onSmileBack(image.id)}
                disabled={!authenticated}
                className="w-10 h-10 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              >
                <Smile className="h-5 w-5" />
              </Button>
              <div className="flex gap-2">
                {authenticated && userId === image.user_id && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => onDelete(image.id)}
                    className="w-10 h-10 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

