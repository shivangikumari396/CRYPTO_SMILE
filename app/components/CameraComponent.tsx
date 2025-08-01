'use client';

import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera } from 'lucide-react';

interface CameraComponentProps {
  onCapture: (blob: Blob) => void;
}

export const CameraComponent = ({ onCapture }: CameraComponentProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const initCamera = async () => {
      try {
        console.log('Initializing camera...');
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          }
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          // Wait for video to be ready
          videoRef.current.onloadedmetadata = () => {
            console.log('Video stream is ready');
            setIsCameraReady(true);
          };
        }
        setStream(mediaStream);
      } catch (error) {
        console.error('Error accessing camera:', error);
        setIsCameraReady(false);
      }
    };

    initCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [mounted]);

  const capturePhoto = () => {
    console.log('Attempting to capture photo...');
    console.log('Camera ready:', isCameraReady);
    console.log('Stream available:', !!stream);
    console.log('Video element:', !!videoRef.current);
    console.log('Canvas element:', !!canvasRef.current);

    if (!mounted || !videoRef.current || !canvasRef.current || !stream || !isCameraReady) {
      console.error('Cannot capture photo: Camera not ready');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      console.error('Cannot capture photo: Failed to get canvas context');
      return;
    }

    try {
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw the video frame to the canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert the canvas to a blob
      canvas.toBlob((blob) => {
        if (blob) {
          console.log('Photo captured successfully, size:', blob.size);
          onCapture(blob);
        } else {
          console.error('Failed to create blob from canvas');
        }
      }, 'image/jpeg', 0.95);
    } catch (error) {
      console.error('Error capturing photo:', error);
    }
  };

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        className="w-10 h-10 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
        disabled
      >
        <Camera className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <div className="relative">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-[280px] h-[280px] rounded-lg border-2 border-black object-cover"
      />
      <canvas
        ref={canvasRef}
        className="hidden"
      />
      <Button
        onClick={capturePhoto}
        disabled={!isCameraReady}
        className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black text-white hover:bg-gray-800 disabled:bg-gray-400"
      >
        {isCameraReady ? 'Take Photo' : 'Camera Loading...'}
      </Button>
    </div>
  );
}; 