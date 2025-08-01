'use client';

import { createClient } from '@supabase/supabase-js'
import type { Image } from '../types';
import { supabase } from '../lib/supabase';
import type { Bucket } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

// Create a dynamic import for html2canvas to avoid SSR issues
let html2canvas: any = null;
if (isBrowser) {
  import('html2canvas').then((module) => {
    html2canvas = module.default;
  });
}

// Helper function to check if we're in a browser environment
const checkBrowser = () => {
  if (!isBrowser) {
    throw new Error('This function can only be called in a browser environment');
  }
};

export const initCamera = async (videoRef: React.RefObject<HTMLVideoElement>) => {
    checkBrowser();

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' }
        });

        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }

        return stream;
    } catch (error) {
        console.error('Error initializing camera:', error);
        return null;
    }
};

export const uploadImage = async (file: File, userId: string): Promise<Image | null> => {
    checkBrowser();

    try {
        console.log('Starting image upload...');
        const timestamp = new Date().toISOString();
        const filename = `${userId}/${timestamp}.jpg`;

        // First check if the bucket exists
        const { data: buckets, error: bucketsError } = await supabase
            .storage
            .listBuckets();

        if (bucketsError) {
            console.error('Error checking buckets:', bucketsError);
            throw new Error('Failed to check storage buckets');
        }

        console.log('Available buckets:', buckets);

        let photosBucket = buckets?.find(b => b.name === 'photos');
        if (!photosBucket) {
            console.log('Creating photos bucket...');
            const { data: newBucket, error: createError } = await supabase
                .storage
                .createBucket('photos', {
                    public: true,
                    allowedMimeTypes: ['image/jpeg', 'image/png'],
                    fileSizeLimit: 5242880 // 5MB
                });

            if (createError) {
                console.error('Error creating bucket:', createError);
                throw new Error('Failed to create storage bucket');
            }

            if (!newBucket) {
                throw new Error('Failed to create storage bucket: No bucket data returned');
            }

            photosBucket = newBucket;
            console.log('Created new photos bucket:', photosBucket);
        }

        if (!photosBucket) {
            throw new Error('Failed to get or create photos bucket');
        }

        console.log('Uploading to bucket:', photosBucket.name);
        const { data, error } = await supabase.storage
            .from('photos')
            .upload(filename, file, {
                contentType: 'image/jpeg',
                cacheControl: '3600',
                upsert: false
            });

        if (error) {
            console.error('Error uploading to storage:', error);
            throw error;
        }

        console.log('Getting public URL for uploaded image');
        const { data: { publicUrl } } = supabase.storage
            .from('photos')
            .getPublicUrl(filename);

        console.log('Saving image metadata to database');
        const { error: dbError } = await supabase
            .from('photos')
            .insert({
                url: publicUrl,
                user_id: userId,
                is_nounish: false,
                smile_count: 0
            });

        if (dbError) {
            console.error('Error saving to database:', dbError);
            throw dbError;
        }

        console.log('Image upload completed successfully');
        return {
            id: filename,
            url: publicUrl,
            timestamp: timestamp,
            created_at: timestamp,
            user_id: userId,
            smile_count: 0,
            smileCount: 0,
            is_nounish: false,
            isNounish: false,
            isLoading: false,
            smileScore: undefined,
            hasWon: undefined
        };
    } catch (error) {
        console.error('Error uploading image:', error);
        // Show a more user-friendly error message
        if (error instanceof Error) {
            if (error.message.includes('Bucket not found')) {
                throw new Error('Storage not configured. Please create a "photos" bucket in your Supabase project.');
            }
        }
        throw error;
    }
};

export const compressImage = async (blob: Blob): Promise<Blob> => {
    checkBrowser();

    try {
        // Create an image element
        const img = new Image();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) return blob;

        // Create a URL for the blob
        const url = URL.createObjectURL(blob);

        // Wait for the image to load
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = url;
        });

        // Calculate new dimensions while maintaining aspect ratio
        let width = img.width;
        let height = img.height;
        const maxDimension = 1280;

        if (width > height && width > maxDimension) {
            height = (height * maxDimension) / width;
            width = maxDimension;
        } else if (height > maxDimension) {
            width = (width * maxDimension) / height;
            height = maxDimension;
        }

        // Set canvas dimensions
        canvas.width = width;
        canvas.height = height;

        // Draw and compress the image
        ctx.drawImage(img, 0, 0, width, height);

        // Clean up
        URL.revokeObjectURL(url);

        // Convert canvas to blob
        return new Promise((resolve) => {
            canvas.toBlob((compressedBlob) => {
                resolve(compressedBlob || blob);
            }, 'image/jpeg', 0.85);
        });
    } catch (error) {
        console.error('Error compressing image:', error);
        return blob;
    }
};

export const loadExistingPhotos = async (): Promise<Image[]> => {
    checkBrowser();

    try {
        const { data, error } = await supabase
            .from('photos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        return data.map(photo => ({
            id: photo.id,
            url: photo.url,
            timestamp: photo.created_at,
            created_at: photo.created_at,
            user_id: photo.user_id,
            smile_count: photo.smile_count,
            smileCount: photo.smile_count,
            is_nounish: photo.is_nounish,
            isNounish: photo.is_nounish,
            isLoading: false,
            smileScore: photo.smile_score,
            hasWon: photo.smile_score > 3
        }));
    } catch (error) {
        console.error('Error loading photos:', error);
        return [];
    }
};

export const handleSmileBack = async (imageId: string): Promise<void> => {
    checkBrowser();

    try {
        const { error } = await supabase
            .from('photos')
            .update({ smile_count: supabase.rpc('increment') })
            .eq('id', imageId);

        if (error) throw error;
    } catch (error) {
        console.error('Error handling smile back:', error);
        throw error;
    }
};

export const deletePhoto = async (imageId: string, userId: string): Promise<void> => {
    checkBrowser();

    try {
        const { error } = await supabase
            .from('photos')
            .delete()
            .eq('id', imageId)
            .eq('user_id', userId);

        if (error) throw error;
    } catch (error) {
        console.error('Error deleting photo:', error);
        throw error;
    }
};