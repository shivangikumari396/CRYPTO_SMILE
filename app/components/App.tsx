"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Camera, Smile, Share, Trash2, LogOut } from "lucide-react";
import { createClient } from '@supabase/supabase-js'
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { ImageGrid } from './ImageGrid';
import { initCamera, uploadImage, compressImage, loadExistingPhotos, handleSmileBack, deletePhoto } from '../utils/camera';
import { GoFundSmiles } from './GoFundSmiles';
import { NOUNS_SVG } from '../constants/nouns';
import { SMILE_CONTRACT_ADDRESS, SMILE_CONTRACT_ABI, BASE_CHAIN_ID, BASE_CONFIG } from '../constants/contracts';
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Image, LoadedImage } from '../types';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

const App = () => {
  const { login, authenticated, user, logout } = usePrivy();
  const { wallets } = useWallets();
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [images, setImages] = useState<Image[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | React.ReactNode>('');
  const [processedImages] = useState(new Set<string>());
  const [nounsFilterEnabled, setNounsFilterEnabled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !isBrowser) return;
    
    const savedValue = localStorage.getItem('nounsFilterEnabled') === 'true';
    setNounsFilterEnabled(savedValue);
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !isBrowser) return;

    const loadImages = async () => {
      try {
        const loadedImages = await loadExistingPhotos() as LoadedImage[];
        setImages(loadedImages.map(img => ({
          ...img,
          timestamp: img.created_at,
          isLoading: false,
          smileCount: img.smile_count,
          smileScore: img.smile_score,
          hasWon: img.hasWon,
          isNounish: img.is_nounish
        })));
      } catch (error) {
        console.error('Error loading images:', error);
      }
    };
    
    loadImages();
    
    const initCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          }
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setStream(mediaStream);
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setUploadStatus('Error accessing camera. Please check permissions.');
        setTimeout(() => setUploadStatus(''), 3000);
      }
    };

    initCamera();

    const initContract = async () => {
      if (!authenticated || wallets.length === 0) return;
      
      try {
        const wallet = wallets[0];
        const provider = await wallet.getEthersProvider();
        
        if (!provider) {
          throw new Error('Failed to get provider');
        }

        const network = await provider.getNetwork();
        
        if (network.chainId !== BASE_CHAIN_ID) {
          setUploadStatus('Switching to Base network...');
          try {
            await wallet.switchChain(BASE_CHAIN_ID);
          } catch (switchError: any) {
            if (switchError.code === 4902) {
              try {
                await provider.send('wallet_addEthereumChain', [{
                  chainId: `0x${BASE_CHAIN_ID.toString(16)}`,
                  chainName: BASE_CONFIG.name,
                  nativeCurrency: BASE_CONFIG.nativeCurrency,
                  rpcUrls: [BASE_CONFIG.rpcUrls.default, BASE_CONFIG.rpcUrls.public],
                  blockExplorerUrls: [BASE_CONFIG.blockExplorers.default.url],
                }]);
                await wallet.switchChain(BASE_CHAIN_ID);
              } catch (addError) {
                console.error('Error adding Base chain:', addError);
                throw new Error('Failed to add Base network to wallet');
              }
            } else {
              throw switchError;
            }
          }
        }

        const updatedProvider = await wallet.getEthersProvider();
        const currentNetwork = await updatedProvider.getNetwork();
        if (currentNetwork.chainId !== BASE_CHAIN_ID) {
          throw new Error('Failed to switch to Base network');
        }

        const signer = updatedProvider.getSigner();
        const smilePleaseContract = new ethers.Contract(
          SMILE_CONTRACT_ADDRESS,
          SMILE_CONTRACT_ABI,
          signer as unknown as ethers.ContractRunner
        );
        
        try {
          await smilePleaseContract.getOracleFee();
          setContract(smilePleaseContract);
        } catch (error) {
          console.error('Contract verification failed:', error);
          throw new Error('Failed to connect to contract on Base');
        }

        // Add event listener after contract is initialized
        if (smilePleaseContract) {
          smilePleaseContract.on("SmileAnalysisReceived", 
            async (requestId: string, photoUrl: string, smileScore: number) => {
              // Check if we've already processed this image
              if (processedImages.has(photoUrl)) {
                console.log('Already processed this image, skipping:', photoUrl);
                return;
              }
              processedImages.add(photoUrl);

              const hasWon = smileScore > 3;
              console.log('Smile analysis received:', { requestId, photoUrl, smileScore, hasWon });

              if (hasWon) {
                // Check if image already exists in Supabase
                const { data: existingPhoto } = await supabase
                  .from('photos')
                  .select()
                  .eq('image_url', photoUrl)
                  .single();

                if (!existingPhoto) {
                  // Only insert if photo doesn't exist
                  const isNounish = localStorage.getItem('nounsFilterEnabled') === 'true';
                  const { error } = await supabase
                    .from('photos')
                    .insert({
                      user_id: user!.id,
                      image_url: photoUrl,
                      timestamp: new Date().toISOString(),
                      smile_score: smileScore,
                      is_nounish: isNounish,
                      smile_count: 0
                    });

                  if (error) {
                    console.error('Error saving to Supabase:', error);
                    setUploadStatus('Won tokens but failed to save photo');
                    setTimeout(() => setUploadStatus(''), 3000);
                  }
                }
              }

              setImages(prev => prev.map(img => {
                if (img.url === photoUrl) {
                  return {
                    ...img,
                    isLoading: false,
                    smileScore,
                    hasWon: hasWon,
                    isNounish: nounsFilterEnabled,
                    is_nounish: nounsFilterEnabled
                  };
                }
                return img;
              }));

              // If not a winning smile, remove it from the array after showing feedback
              if (!hasWon) {
                setTimeout(() => {
                  setImages(prev => prev.filter(img => img.url !== photoUrl));
                }, 3000);
              }

              // Updated feedback messages
              if (hasWon) {
                setUploadStatus(`🎉 Amazing smile! Score: ${smileScore}/5 - You won 0.001 USDC 🎊`);
              } else {
                let message;
                switch(smileScore) {
                  case 1:
                    message = `Come on, show us your teeth! Your smile score: ${smileScore}/5`;
                    break;
                  case 2:
                    message = `Almost there! Give us a bigger smile! Score: ${smileScore}/5`;
                    break;
                  case 3:
                    message = `So close! Just smile a bit more genuinely! Score: ${smileScore}/5`;
                    break;
                  default:
                    message = `Try again with a bigger smile! Score: ${smileScore}/5`;
                }
                setUploadStatus(message);
              }
              
              setTimeout(() => {
                setUploadStatus('');
                setLoading(false);
              }, 3000);
            }
          );
        }
      } catch (error) {
        console.error('Error initializing contract:', error);
        setUploadStatus('Failed to connect to Base network');
        setTimeout(() => setUploadStatus(''), 3000);
      }
    };

    initContract();

    return () => {
      // Cleanup event listener
      if (contract) {
        contract.removeAllListeners("SmileAnalysisReceived");
      }
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [authenticated, wallets, mounted]);

  const handleSmileBackLocal = useCallback(async (imageId: string) => {
    if (!isBrowser) return;
    
    try {
      await handleSmileBack(imageId);
      setImages(prev => prev.map(img => {
        if (img.id === imageId) {
          return {
            ...img,
            smileCount: img.smileCount + 1,
            smile_count: img.smile_count + 1
          };
        }
        return img;
      }));
    } catch (error) {
      console.error('Error handling smile back:', error);
    }
  }, []);

  const capturePhoto = async () => {
    if (!isBrowser || !videoRef.current || !canvasRef.current || !stream) {
      setUploadStatus('Camera not ready. Please wait...');
      setTimeout(() => setUploadStatus(''), 3000);
      return;
    }

    try {
      setLoading(true);
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (!context) {
        throw new Error('Failed to get canvas context');
      }

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw the current video frame to the canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
        }, 'image/jpeg', 0.85);
      });

      // Compress the image
      const compressedBlob = await compressImage(blob);

      // Create a file from the blob
      const file = new File([compressedBlob], 'photo.jpg', { type: 'image/jpeg' });

      // Upload the image
      if (user) {
        try {
          const uploadedImage = await uploadImage(file, user.id);
          if (uploadedImage) {
            setImages(prev => [uploadedImage, ...prev]);
            setUploadStatus('Photo captured and uploaded successfully!');
          }
        } catch (error) {
          console.error('Error uploading image:', error);
          if (error instanceof Error) {
            if (error.message.includes('Bucket not found')) {
              setUploadStatus('Storage not configured. Please create a "photos" bucket in your Supabase project.');
            } else {
              setUploadStatus('Error uploading photo. Please try again.');
            }
          }
          setTimeout(() => setUploadStatus(''), 5000);
        }
      }

      setLoading(false);
    } catch (error) {
      console.error('Error capturing photo:', error);
      setUploadStatus('Error capturing photo. Please try again.');
      setLoading(false);
      setTimeout(() => setUploadStatus(''), 3000);
    }
  };

  const toggleNounsFilter = () => {
    if (!isBrowser) return;
    
    const newValue = !nounsFilterEnabled;
    setNounsFilterEnabled(newValue);
    localStorage.setItem('nounsFilterEnabled', String(newValue));
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-yellow-100">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Loading...</h1>
          <p className="text-lg">Please wait while we load the application.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-yellow-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Based Smiles</h1>
          {authenticated ? (
            <Button onClick={logout} variant="outline">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          ) : (
            <Button onClick={login}>Connect Wallet</Button>
          )}
        </div>

        {authenticated ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <Card className="p-4">
                <div className="aspect-video relative bg-black rounded-lg overflow-hidden mb-4">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                </div>
                <Button
                  onClick={capturePhoto}
                  disabled={loading}
                  className="w-full"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  {loading ? 'Processing...' : 'Take Photo'}
                </Button>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Nouns Filter</h2>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={nounsFilterEnabled}
                      onCheckedChange={toggleNounsFilter}
                    />
                    <Label>Enable</Label>
                  </div>
                </div>
                <div className="aspect-video relative bg-black rounded-lg overflow-hidden">
                  {nounsFilterEnabled ? (
                    <div
                      className="w-full h-full"
                      dangerouslySetInnerHTML={{ __html: NOUNS_SVG }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      Enable Nouns Filter to see preview
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {uploadStatus && (
              <div className="mb-8 p-4 bg-white rounded-lg shadow">
                <p className="text-center">{uploadStatus}</p>
              </div>
            )}

            <ImageGrid
              images={images}
              authenticated={authenticated}
              onSmileBack={handleSmileBackLocal}
              onDelete={async (imageId) => {
                if (user?.id) {
                  await deletePhoto(imageId, user.id);
                  setImages(prev => prev.filter(img => img.id !== imageId));
                }
              }}
              userId={user?.id}
              shimmerStyle="bg-yellow-200"
            />

            <GoFundSmiles />
          </>
        ) : (
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-4">
              Connect your wallet to start sharing smiles
            </h2>
            <p className="text-gray-600 mb-8">
              Share your smiles with the world and earn rewards!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
