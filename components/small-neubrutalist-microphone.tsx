"use client"

import { useState, useRef, useCallback, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Mic, MicOff } from 'lucide-react'

interface SmallNeubrutalistMicrophoneProps {
  onRecordingComplete?: (blob: Blob) => void;
  handsFree?: boolean;
}

export const SmallNeubrutalistMicrophone = ({
  onRecordingComplete,
  handsFree = false,
}: SmallNeubrutalistMicrophoneProps) => {
  const [isRecording, setIsRecording] = useState(false)
  const [isHandsFree, setIsHandsFree] = useState(false)
  const [isPushing, setIsPushing] = useState(false)
  const [filePath, setFilePath] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => {
    setMounted(true)
  }, [])

  const startRecording = async () => {
    if (!mounted) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        if (onRecordingComplete) {
          onRecordingComplete(blob)
        }
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (error) {
      console.error('Error accessing microphone:', error)
    }
  }

  const stopRecording = () => {
    if (!mounted || !mediaRecorderRef.current) return
    mediaRecorderRef.current.stop()
    setIsRecording(false)
  }

  const handleRecordingToggle = () => {
    if (!mounted) return
    if (isHandsFree) {
      if (isRecording) {
        stopRecording()
      } else {
        startRecording()
      }
    }
  }

  const handleMouseDown = () => {
    if (!mounted) return
    setIsPushing(true)
    if (!isHandsFree) {
      startRecording()
    }
  }

  const handleMouseUp = () => {
    if (!mounted) return
    setIsPushing(false)
    if (!isHandsFree) {
      stopRecording()
    }
  }

  const handleHandsFreeToggle = (checked: boolean) => {
    if (!mounted) return
    setIsHandsFree(checked)
    if (!checked && isRecording) {
      stopRecording()
    }
  }

  useEffect(() => {
    if (!mounted) return
    const handleMouseUpGlobal = () => {
      if (isPushing && !isHandsFree) {
        setIsPushing(false)
        stopRecording()
      }
    }

    document.addEventListener('mouseup', handleMouseUpGlobal)
    return () => {
      document.removeEventListener('mouseup', handleMouseUpGlobal)
    }
  }, [isPushing, isHandsFree, stopRecording, mounted])

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        className="w-10 h-10 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
        disabled
      >
        <Mic className="h-4 w-4" />
      </Button>
    )
  }

  return (
    <div className="flex flex-col items-start space-y-4 p-4 bg-white">
      <div className="flex items-center space-x-4">
        <Button
          className={`h-10 w-10 p-0 rounded-md transition-all duration-200 ease-in-out 
                      ${isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-white hover:bg-gray-100'} 
                      border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]
                      ${isPushing ? 'translate-x-1 translate-y-1 shadow-[0px_0px_0px_0px_rgba(0,0,0,1)]' : ''}
                      active:translate-x-1 active:translate-y-1 active:shadow-[0px_0px_0px_0px_rgba(0,0,0,1)]`}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onClick={handleRecordingToggle}
          aria-label={isRecording ? "Stop Recording" : "Start Recording"}
        >
          {isRecording ? (
            <MicOff className={`w-5 h-5 ${isPushing ? 'animate-pulse' : ''}`} />
          ) : (
            <Mic className={`w-5 h-5 ${isPushing ? 'animate-pulse' : ''}`} />
          )}
        </Button>
        <div className="flex items-center space-x-2 text-black">
          <Switch
            id="hands-free-mode"
            checked={isHandsFree}
            onCheckedChange={handleHandsFreeToggle}
            className="data-[state=checked]:bg-black"
          />
          <Label htmlFor="hands-free-mode" className="text-sm">Hands-free</Label>
        </div>
      </div>
      {filePath && (
        <div className="w-full mt-2 p-2 bg-gray-100 border-2 border-black rounded-md">
          <p className="text-black text-xs break-all">Recording: {filePath}</p>
        </div>
      )}
    </div>
  )
}