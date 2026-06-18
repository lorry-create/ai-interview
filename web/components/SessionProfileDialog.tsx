'use client';

import { useState, useEffect } from 'react';
import { Loader2, RefreshCw, X, Brain, CheckCircle2, Check, AlertCircle, UserCog } from 'lucide-react';
import { getSessionProfile, type AbilityProfile } from '@/lib/api/profile';
import { AbilityRadarChart } from './RadarChart';
import { SkillTags } from './SkillTags';
import { Button } from './ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from './ui/dialog';

interface Props {
    sessionId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function SessionProfileDialog({ sessionId, open, onOpenChange }: Props) {
    const [profile, setProfile] = useState<AbilityProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        if (open && sessionId) {
            loadProfile();
        }
    }, [open, sessionId]);

    async function loadProfile() {
        setLoading(true);
        const response = await getSessionProfile(sessionId);

        if (response.success && response.profile) {
            setProfile(response.profile);
            setGenerating(false);
        } else {
            setProfile(null);
            setGenerating(true); // 画像正在生成中
        }
        setLoading(false);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Brain className="w-5 h-5 text-teal-600" />
                        本轮面试能力评估
                    </DialogTitle>
                </DialogHeader>

                {/* 加载状态 */}
                {loading && (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 text-teal-600 animate-spin mb-4" />
                        <p className="text-sm text-gray-500">加载中...</p>
                    </div>
                )}

                {/* 生成中状态 */}
                {!loading && generating && (
                    <div className="flex flex-col items-center justify-center py-20 px-6">
                        <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mb-4">
                            <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">画像生成中</h3>
                        <p className="text-sm text-gray-500 text-center mb-6 max-w-sm">
                            AI 正在分析您的面试表现，请稍等片刻...
                        </p>
                        <Button
                            onClick={loadProfile}
                            variant="outline"
                            className="flex items-center gap-2"
                        >
                            <RefreshCw className="w-4 h-4" />
                            刷新
                        </Button>
                    </div>
                )}

                {/* 有数据 - 显示画像 */}
                {!loading && !generating && profile && (
                    <div className="space-y-6">
                        {/* 雷达图 */}
                        <div className="bg-gray-50 rounded-xl p-6">
                            <h3 className="text-base font-semibold text-gray-900 mb-4">能力雷达图</h3>
                            <AbilityRadarChart data={profile} />
                        </div>

                        {/* 技能标签 */}
                        {profile.skill_tags && profile.skill_tags.length > 0 && (
                            <div className="bg-blue-50/40 backdrop-blur-md border border-blue-100/50 shadow-sm rounded-xl p-6 transition-all hover:bg-blue-50/60">
                                <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
                                    <div className="w-1.5 h-4 bg-blue-500 rounded-full"></div>
                                    技能标签
                                </h3>
                                <SkillTags tags={profile.skill_tags} />
                            </div>
                        )}

                        {/* 综合评价 */}
                        {profile.overall_assessment && (
                            <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-1.5 h-7 bg-[#1d4ed8] rounded-full"></div>
                                        <h3 className="text-xl font-bold text-slate-800">综合评价 (Comprehensive Evaluation)</h3>
                                    </div>
                                    <UserCog className="w-12 h-12 text-slate-200" />
                                </div>
                                <div className="text-slate-700 leading-relaxed text-justify text-base">
                                    <span className="float-left text-[3.5rem] font-bold text-[#1d4ed8] mr-3 mt-1 leading-none">
                                        {profile.overall_assessment.trim().charAt(0)}
                                    </span>
                                    {profile.overall_assessment.trim().slice(1)}
                                </div>
                            </div>
                        )}

                        {/* 优势和不足 */}
                        {(profile.key_strengths && profile.key_strengths.length > 0 ||
                            profile.key_weaknesses && profile.key_weaknesses.length > 0) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {profile.key_strengths && profile.key_strengths.length > 0 && (
                                        <div className="bg-[#f0fdf4] rounded-2xl border border-[#dcfce7] p-6 shadow-sm h-full">
                                            <div className="flex items-center gap-4 mb-6">
                                                <div className="w-12 h-12 rounded-2xl bg-[#22c55e] flex items-center justify-center shadow-sm flex-shrink-0">
                                                    <Check className="w-7 h-7 text-white stroke-[3px]" />
                                                </div>
                                                <h3 className="text-[#15803d] font-bold text-base leading-tight uppercase">
                                                    主要优势 (KEY<br />STRENGTHS)
                                                </h3>
                                            </div>
                                            <ul className="space-y-4">
                                                {profile.key_strengths.map((strength, index) => (
                                                    <li key={index} className="flex items-start gap-3">
                                                        <Check className="w-5 h-5 text-[#22c55e] flex-shrink-0 mt-0.5" />
                                                        <span className="text-slate-700 font-medium">{strength}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {profile.key_weaknesses && profile.key_weaknesses.length > 0 && (
                                        <div className="bg-[#fff5f0] rounded-2xl border border-[#ffedd5] p-6 shadow-sm h-full">
                                            <div className="flex items-center gap-4 mb-6">
                                                <div className="w-12 h-12 rounded-2xl bg-[#9a3412] flex items-center justify-center shadow-sm flex-shrink-0">
                                                    <span className="text-white font-black text-2xl leading-none">!</span>
                                                </div>
                                                <h3 className="text-[#9a3412] font-bold text-base leading-tight uppercase">
                                                    待提升项 (AREAS FOR<br />IMPROVEMENT)
                                                </h3>
                                            </div>
                                            <ul className="space-y-4">
                                                {profile.key_weaknesses.map((weakness, index) => (
                                                    <li key={index} className="flex items-start gap-3">
                                                        <span className="text-[#dc2626] font-black text-lg leading-none flex-shrink-0 mt-0.5">!</span>
                                                        <span className="text-slate-700 font-medium">{weakness}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
