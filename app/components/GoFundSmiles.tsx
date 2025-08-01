'use client';

import { useState, useEffect } from 'react';
import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { USDC_ADDRESS, USDC_ABI, RPC_URL } from '@/app/constants/contracts';

export const GoFundSmiles = () => {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !wallets.length) return;

    const fetchBalance = async () => {
      try {
        const wallet = wallets[0];
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const usdcContract = new ethers.Contract(USDC_ADDRESS, USDC_ABI, provider);
        const balance = await usdcContract.balanceOf(wallet.address);
        setBalance(ethers.formatUnits(balance, 6)); // USDC has 6 decimals
      } catch (error) {
        console.error('Error fetching balance:', error);
      }
    };

    fetchBalance();
  }, [mounted, wallets]);

  const handleDonate = async () => {
    if (!wallets.length) return;

    try {
      const wallet = wallets[0];
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const signer = await provider.getSigner();
      const usdcContract = new ethers.Contract(USDC_ADDRESS, USDC_ABI, signer);

      const amount = ethers.parseUnits('0.001', 6); // 0.001 USDC
      const tx = await usdcContract.transfer(USDC_ADDRESS, amount);
      await tx.wait();

      // Refresh balance after donation
      const balance = await usdcContract.balanceOf(wallet.address);
      setBalance(ethers.formatUnits(balance, 6));
    } catch (error) {
      console.error('Error donating:', error);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-lg font-semibold">Your USDC Balance: {balance}</p>
        </div>
        <Button
          onClick={() => setIsDialogOpen(true)}
          className="bg-black text-white hover:bg-gray-800"
        >
          Donate
        </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Donate to Based Smiles</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Support the project by donating USDC!</p>
            <Button
              onClick={handleDonate}
              className="w-full bg-black text-white hover:bg-gray-800"
            >
              Donate 0.001 USDC
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
