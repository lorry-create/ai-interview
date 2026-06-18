"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface AudioWaveformProps {
  status: 'initializing' | 'listening' | 'speaking' | 'processing' | 'idle';
  bpm?: number; // 节奏参数，默认 100
  className?: string;
}

export function AudioWaveform({ status, bpm = 100, className }: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let phase = 0;
    let lastTime = performance.now();

    // Handle High DPI displays for crisp rendering
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };
    window.addEventListener('resize', resize);
    resize();

    const render = (time: number) => {
      const deltaTime = time - lastTime;
      lastTime = time;

      const width = canvas.getBoundingClientRect().width;
      const height = canvas.getBoundingClientRect().height;

      // Clear the canvas with a transparent background
      ctx.clearRect(0, 0, width, height);

      // 计算当前的基础节拍振幅
      // BPM (Beats Per Minute) -> 每秒拍数 (BPS) = BPM / 60
      // 我们用时间 time 来计算一个周期性的波动
      const bps = bpm / 60;
      // 使用正弦波模拟心脏跳动/呼吸的节奏
      const rhythmPulse = Math.sin(time * 0.001 * Math.PI * 2 * bps);
      
      // 基础振幅和基于节奏的动态振幅
      // 无论是否说话，都保持固定的节奏律动
      const baseAmplitude = 0.2; // 稳定的基础起伏
      const pulseAmplitude = 0.15; // 随节奏起伏的幅度
      
      // 最终振幅平滑变化
      const targetAmplitude = baseAmplitude + rhythmPulse * pulseAmplitude;
      
      // 平滑插值
      let currentAmplitude = targetAmplitude;

      // Color themes based on Light Mode design system
      let r = 59, g = 130, b = 246; // Default: Blue-500 (Speaking)
      if (status === 'listening') { r = 20; g = 184; b = 166; } // Teal-500
      if (status === 'processing') { r = 245; g = 158; b = 11; } // Amber-500
      if (status === 'initializing' || status === 'idle') { r = 148; g = 163; b = 184; } // Slate-400

      // Helper function to draw a single wave layer
      const drawLayer = (
        opacity: number, 
        phaseOffset: number, 
        frequency: number, 
        ampMultiplier: number, 
        lineWidth: number
      ) => {
        ctx.beginPath();
        
        // 性能优化：降低采样密度，步长从 1 提升到 2 或 3 不影响视觉，但能显著降低 CPU 计算量
        const step = 2;
        for (let x = 0; x <= width; x += step) {
          // Normalize X axis to a [-2, 2] range to apply the Gaussian bell curve
          const nx = (x / width) * 4 - 2;
          // Gaussian attenuation ensures waves taper off elegantly at the edges
          const attenuation = Math.exp(-nx * nx);
          
          // Calculate Y position with Sine wave + Amplitude + Phase + Attenuation
          const y = Math.sin(x * frequency + phase + phaseOffset) * currentAmplitude * ampMultiplier * attenuation * (height / 2);
          
          if (x === 0) {
            ctx.moveTo(x, height / 2 + y);
          } else {
            ctx.lineTo(x, height / 2 + y);
          }
        }

        // Apply horizontal gradient for a fading effect at the ends
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${opacity})`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.strokeStyle = gradient;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // Advanced styling: glow effect (shadow)
        // 性能优化：在低端设备上可以考虑关闭 shadowBlur 或减小范围
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, ${opacity * 0.6})`;
        ctx.shadowBlur = 12;
        
        ctx.stroke();
      };

      // Draw 3 layers of Bezier waves with varying speeds, opacities, and amplitudes
      drawLayer(0.15, Math.PI / 1.5, 0.012, 0.3, 1.5); // Background slow & small layer
      drawLayer(0.4, Math.PI / 3, 0.018, 0.6, 2.0);    // Middle medium layer
      drawLayer(0.8, 0, 0.025, 0.9, 3.0);              // Foreground primary layer

      // Update phase to animate waves over time (不受状态影响的恒定流动)
      const baseSpeed = 0.04;
      // 使用 deltaTime 确保在不同刷新率的屏幕上流动速度一致
      phase -= baseSpeed * (deltaTime / 16.66); 

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [status, bpm]);

  return (
    <div className={cn("relative w-full h-full flex items-center justify-center p-4", className)}>
        <canvas 
          ref={canvasRef} 
          className="w-full h-full block absolute inset-0" 
          style={{ 
            filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.05)) blur(0.5px)',
            // Hardware acceleration hints
            transform: 'translateZ(0)',
            willChange: 'transform'
          }}
        />
    </div>
  );
}
