import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MicroExpressionPanel } from './MicroExpressionPanel';

export function CameraPreview({ isActive, onToggle }: { isActive: boolean; onToggle: () => void }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    useEffect(() => {
        let mounted = true;

        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 1280, height: 720 },
                    audio: false
                });
                
                if (mounted) {
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                    streamRef.current = stream;
                    setError(null);
                } else {
                    stream.getTracks().forEach(track => track.stop());
                }
            } catch (err: any) {
                if (mounted) {
                    if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
                        setError('未获得摄像头权限，请在浏览器中允许访问摄像头。');
                    } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
                        setError('未检测到摄像头设备，请检查硬件连接。');
                    } else {
                        setError('无法访问摄像头，请检查权限设置或设备连接。');
                    }
                    // Use console.warn instead of console.error to avoid Next.js error overlay in dev mode
                    console.warn('Warning accessing camera:', err);
                }
            }
        };

        if (isActive) {
            startCamera();
        } else {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
        }

        return () => {
            mounted = false;
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
        };
    }, [isActive]);

    return (
        <div className="hidden md:flex flex-col h-full bg-slate-50 border-l border-slate-200 w-72 lg:w-80 xl:w-96 shadow-inner overflow-hidden relative shrink-0">
            <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center shrink-0">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2 text-sm">
                    <Camera className="w-4 h-4 text-indigo-600" />
                    面试监控
                </h3>
                <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={onToggle}
                    className={isActive ? "text-slate-500 hover:text-red-500 hover:bg-red-50 h-8 w-8" : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 h-8 w-8"}
                    title={isActive ? "关闭摄像头" : "开启摄像头"}
                >
                    {isActive ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
                </Button>
            </div>
            
            <div className="flex-1 p-4 flex flex-col items-center overflow-y-auto custom-scrollbar">
                <div className="relative w-full aspect-video bg-slate-900 rounded-xl overflow-hidden shadow-lg ring-1 ring-slate-900/10 shrink-0">
                    {isActive ? (
                        <>
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover transform -scale-x-100"
                            />
                            {error && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-white p-4 text-center">
                                    <AlertCircle className="w-8 h-8 text-red-400 mb-2" />
                                    <p className="text-xs">{error}</p>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800 text-slate-400">
                            <CameraOff className="w-10 h-10 mb-2 opacity-50" />
                            <p className="text-xs font-medium">摄像头已关闭</p>
                        </div>
                    )}
                </div>
                
                <div className="mt-4 text-center space-y-2 px-2 shrink-0">
                    <p className="text-xs text-slate-500 leading-relaxed">
                        开启摄像头有助于模拟真实的面试环境，提升您的面试体验。
                    </p>
                    <p className="text-[10px] text-slate-400">
                        提示：视频仅在本地渲染显示，保护您的隐私安全。
                    </p>
                </div>

                <MicroExpressionPanel isActive={isActive} />
            </div>
        </div>
    );
}
