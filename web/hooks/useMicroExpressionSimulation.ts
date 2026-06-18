import { useState, useEffect, useRef, useCallback } from 'react';

export type EmotionType = 'Happiness' | 'Sadness' | 'Anger' | 'Surprise' | 'Fear' | 'Disgust' | 'Neutral';

export const FACS_MAPPING: Record<EmotionType, string[]> = {
    Happiness: ['AU6', 'AU12'],
    Sadness: ['AU1', 'AU4', 'AU15'],
    Anger: ['AU4', 'AU5', 'AU7', 'AU23'],
    Surprise: ['AU1', 'AU2', 'AU5', 'AU26'],
    Fear: ['AU1', 'AU2', 'AU4', 'AU5', 'AU20', 'AU26'],
    Disgust: ['AU9', 'AU15', 'AU16'],
    Neutral: []
};

export interface MicroExpressionData {
    timestamp: number;
    timeLabel: string;
    emotion: EmotionType;
    intensity: number;
    facs: string[];
}

export interface SimulationParams {
    frequency: number; // 次/分钟 (10-120)
    amplitudeBase: number; // 强度基础值 (0-100)
    weights: Record<Exclude<EmotionType, 'Neutral'>, number>; // 各表情权重
}

const DEFAULT_WEIGHTS: Record<Exclude<EmotionType, 'Neutral'>, number> = {
    Happiness: 30,
    Sadness: 10,
    Anger: 10,
    Surprise: 20,
    Fear: 10,
    Disgust: 20,
};

export function useMicroExpressionSimulation(isActive: boolean) {
    const [params, setParams] = useState<SimulationParams>({
        frequency: 30,
        amplitudeBase: 60,
        weights: DEFAULT_WEIGHTS
    });

    const [currentData, setCurrentData] = useState<MicroExpressionData | null>(null);
    const [history, setHistory] = useState<MicroExpressionData[]>([]);
    
    const stateRef = useRef({
        currentEmotion: 'Neutral' as EmotionType,
        targetIntensity: 0,
        currentIntensity: 0,
        lastEventTime: Date.now(),
        isEventActive: false,
        eventEndTime: 0
    });

    useEffect(() => {
        if (!isActive) {
            setCurrentData(null);
            setHistory([]);
            stateRef.current.currentEmotion = 'Neutral';
            stateRef.current.currentIntensity = 0;
            stateRef.current.targetIntensity = 0;
            stateRef.current.isEventActive = false;
            return;
        }

        const updateInterval = 100; // 每 100ms 更新一次数据
        
        const tick = () => {
            const now = Date.now();
            const state = stateRef.current;
            
            // 计算平均事件间隔 (ms)
            const avgInterval = (60 / params.frequency) * 1000;
            
            if (!state.isEventActive) {
                // 判断是否触发新的微表情事件
                // 随机性：间隔超过 avgInterval * (0.5 + Math.random()) 时触发
                if (now - state.lastEventTime > avgInterval * (0.5 + Math.random())) {
                    // 权重轮盘赌选择表情
                    const weightEntries = Object.entries(params.weights) as [Exclude<EmotionType, 'Neutral'>, number][];
                    const totalWeight = weightEntries.reduce((sum, [_, w]) => sum + w, 0);
                    let randomVal = Math.random() * totalWeight;
                    let selectedEmotion: EmotionType = 'Neutral';
                    
                    for (const [emotion, weight] of weightEntries) {
                        randomVal -= weight;
                        if (randomVal <= 0) {
                            selectedEmotion = emotion;
                            break;
                        }
                    }
                    
                    state.currentEmotion = selectedEmotion;
                    // 强度在 amplitudeBase 附近随机波动 (±20)
                    state.targetIntensity = Math.min(100, Math.max(20, params.amplitudeBase + (Math.random() * 40 - 20)));
                    state.lastEventTime = now;
                    state.isEventActive = true;
                    // 微表情持续时间 (模拟 300ms 到 800ms)
                    const duration = 300 + Math.random() * 500;
                    state.eventEndTime = now + duration;
                } else {
                    state.targetIntensity = 0;
                    state.currentEmotion = 'Neutral';
                }
            } else {
                // 事件进行中，如果过了结束时间则回归 Neutral
                if (now > state.eventEndTime) {
                    state.targetIntensity = 0;
                    if (state.currentIntensity < 5) {
                        state.isEventActive = false;
                        state.currentEmotion = 'Neutral';
                    }
                }
            }

            // 平滑过渡当前强度到目标强度
            // 添加少量随机噪声模拟生理特征
            const noise = (Math.random() - 0.5) * 4;
            state.currentIntensity += (state.targetIntensity - state.currentIntensity) * 0.4 + noise;
            
            // 范围限制
            state.currentIntensity = Math.max(0, Math.min(100, state.currentIntensity));
            
            // Neutral 状态快速衰减
            if (state.currentEmotion === 'Neutral' && state.targetIntensity === 0) {
                state.currentIntensity *= 0.7;
                if (state.currentIntensity < 1) state.currentIntensity = 0;
            }

            const timeLabel = new Date(now).toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' }) + '.' + Math.floor((now % 1000) / 100);
            
            const newData: MicroExpressionData = {
                timestamp: now,
                timeLabel,
                emotion: state.currentIntensity > 5 ? state.currentEmotion : 'Neutral',
                intensity: Math.round(state.currentIntensity * 10) / 10,
                facs: state.currentIntensity > 5 ? FACS_MAPPING[state.currentEmotion] : []
            };

            setCurrentData(newData);
            setHistory(prev => {
                const newHistory = [...prev, newData];
                // 仅保留最近 60 个数据点用于图表展示 (约 6 秒的历史记录)
                if (newHistory.length > 60) {
                    return newHistory.slice(newHistory.length - 60);
                }
                return newHistory;
            });
        };

        const intervalId = setInterval(tick, updateInterval);
        return () => clearInterval(intervalId);
    }, [isActive, params]);

    const exportData = useCallback((format: 'csv' | 'json') => {
        if (history.length === 0) return;
        
        let content = '';
        let filename = `facs_simulation_${Date.now()}`;
        let mimeType = '';

        if (format === 'json') {
            content = JSON.stringify(history, null, 2);
            filename += '.json';
            mimeType = 'application/json';
        } else {
            const headers = ['Timestamp', 'Time', 'Emotion', 'Intensity', 'FACS(AU)'];
            const rows = history.map(item => 
                `${item.timestamp},${item.timeLabel},${item.emotion},${item.intensity},"${item.facs.join('+')}"`
            );
            content = [headers.join(','), ...rows].join('\n');
            filename += '.csv';
            mimeType = 'text/csv;charset=utf-8;';
        }

        const blob = new Blob(['\ufeff' + content], { type: mimeType }); // Add BOM for Excel
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }, [history]);

    return {
        currentData,
        history,
        params,
        setParams,
        exportData
    };
}
