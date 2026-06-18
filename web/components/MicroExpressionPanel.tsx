import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Download, Activity, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMicroExpressionSimulation, EmotionType, FACS_MAPPING } from '@/hooks/useMicroExpressionSimulation';

const EMOTION_COLORS: Record<EmotionType, string> = {
    Happiness: '#10b981', // emerald-500
    Sadness: '#3b82f6', // blue-500
    Anger: '#ef4444', // red-500
    Surprise: '#f59e0b', // amber-500
    Fear: '#8b5cf6', // violet-500
    Disgust: '#14b8a6', // teal-500
    Neutral: '#94a3b8', // slate-400
};

const EMOTION_LABELS: Record<EmotionType, string> = {
    Happiness: '快乐',
    Sadness: '悲伤',
    Anger: '愤怒',
    Surprise: '惊讶',
    Fear: '恐惧',
    Disgust: '厌恶',
    Neutral: '平静',
};

export function MicroExpressionPanel({ isActive }: { isActive: boolean }) {
    const { currentData, history, params, setParams, exportData } = useMicroExpressionSimulation(isActive);

    const emotionDistribution = useMemo(() => {
        if (!history || history.length === 0) return [];
        const counts: Record<string, number> = {};
        history.forEach(item => {
            if (item.emotion !== 'Neutral' && item.intensity > 10) {
                counts[item.emotion] = (counts[item.emotion] || 0) + 1;
            }
        });
        return Object.entries(counts).map(([name, value]) => ({
            name: name as EmotionType,
            value
        }));
    }, [history]);

    if (!isActive) return null;

    return (
        <div className="w-full mt-4 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* 实时数据面板 */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-indigo-500" />
                        实时FACS微表情分析
                    </h4>
                    <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                </div>
                
                <div className="flex items-end justify-between">
                    <div>
                        <div className="text-2xl font-black tabular-nums tracking-tight" style={{ color: currentData ? EMOTION_COLORS[currentData.emotion] : EMOTION_COLORS['Neutral'] }}>
                            {currentData ? EMOTION_LABELS[currentData.emotion] : '等待中...'}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5 h-4">
                            {currentData && currentData.facs.length > 0 
                                ? `AUs: ${currentData.facs.join(' + ')}` 
                                : 'AUs: -'}
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-xl font-bold text-slate-700 tabular-nums">
                            {currentData ? currentData.intensity.toFixed(1) : '0.0'}
                        </div>
                        <div className="text-[10px] text-slate-400">当前强度</div>
                    </div>
                </div>
            </div>

            {/* 图表区域 */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm space-y-4">
                {/* 强度折线图 */}
                <div className="h-32 w-full">
                    <h5 className="text-[10px] font-semibold text-slate-500 mb-1">表情强度波动曲线</h5>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={history} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="timeLabel" hide />
                            <YAxis type="number" domain={[0, 100]} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                            <Tooltip 
                                contentStyle={{ fontSize: '10px', padding: '4px 8px', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                labelStyle={{ display: 'none' }}
                                formatter={(value: any, name: any, props: any) => [
                                    `${Number(value).toFixed(1)} (${EMOTION_LABELS[props.payload.emotion as EmotionType]})`,
                                    'Intensity'
                                ]}
                            />
                            <Line 
                                type="monotone" 
                                dataKey="intensity" 
                                stroke="#6366f1" 
                                strokeWidth={2} 
                                dot={false} 
                                isAnimationActive={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* 情绪分布饼图 & 控制参数 */}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <div className="w-1/2 h-24">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={emotionDistribution.length > 0 ? emotionDistribution : [{ name: 'Neutral', value: 1 }]}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={20}
                                    outerRadius={35}
                                    paddingAngle={2}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {emotionDistribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={EMOTION_COLORS[entry.name]} />
                                    ))}
                                    {emotionDistribution.length === 0 && <Cell fill="#f1f5f9" />}
                                </Pie>
                                <Tooltip 
                                    contentStyle={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}
                                    formatter={(value: any, name: any) => [value, EMOTION_LABELS[name as EmotionType]]}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="text-center text-[9px] text-slate-400 -mt-2">近期表情分布</div>
                    </div>

                    <div className="w-1/2 flex flex-col justify-center space-y-2">
                        <div>
                            <label className="flex justify-between text-[9px] text-slate-500 font-medium mb-1">
                                <span>生成频率</span>
                                <span>{params.frequency} 次/分</span>
                            </label>
                            <input 
                                type="range" 
                                min="10" max="120" step="5"
                                value={params.frequency}
                                onChange={(e) => setParams(p => ({ ...p, frequency: Number(e.target.value) }))}
                                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                        </div>
                        <div>
                            <label className="flex justify-between text-[9px] text-slate-500 font-medium mb-1">
                                <span>基础振幅</span>
                                <span>{params.amplitudeBase}</span>
                            </label>
                            <input 
                                type="range" 
                                min="20" max="100" step="5"
                                value={params.amplitudeBase}
                                onChange={(e) => setParams(p => ({ ...p, amplitudeBase: Number(e.target.value) }))}
                                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
