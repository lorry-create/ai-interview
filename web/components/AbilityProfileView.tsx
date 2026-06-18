'use client';

import { useState, useEffect } from 'react';
import { Loader2, RefreshCw, AlertCircle, CheckCircle2, Check, Brain, Wand2, Lightbulb, UserCog } from 'lucide-react';
import { getOverallProfile, generateProfile, type AbilityProfile } from '@/lib/api/profile';
import { AbilityRadarChart } from './RadarChart';
import { SkillTags } from './SkillTags';
import { Button } from './ui/button';
import { useInterviewStore } from '@/store/useInterviewStore';

export function AbilityProfileView() {
    const [profile, setProfile] = useState<AbilityProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [generatedAt, setGeneratedAt] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadProfile();
    }, []);

    async function loadProfile() {
        setLoading(true);
        setError(null);
        const response = await getOverallProfile();

        if (response.success && response.profile) {
            setProfile(response.profile);
            setGeneratedAt(response.generated_at || null);
        } else {
            setProfile(null);
            setGeneratedAt(null);
        }
        setLoading(false);
    }

    async function handleGenerate() {
        setGenerating(true);
        setError(null);

        // 获取当前 API 配置
        const apiConfig = useInterviewStore.getState().getApiConfigForRequest();

        if (!apiConfig) {
            setError('请先在设置中配置 API Key');
            setGenerating(false);
            return;
        }

        const response = await generateProfile(apiConfig);

        if (response.success && response.profile) {
            setProfile(response.profile);
            setGeneratedAt(new Date().toISOString());
        } else {
            setError(response.message || '生成失败，请稍后重试');
        }
        setGenerating(false);
    }

    // 加载状态
    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full py-20">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
                <p className="text-sm text-slate-500">加载中...</p>
            </div>
        );
    }

    // 空状态 - 尚未生成画像
    if (!profile) {
        return (
            <div className="flex flex-col items-center justify-center h-full py-20 px-6">
                <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4">
                    <Brain className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">尚未生成能力画像</h3>
                <p className="text-sm text-slate-500 text-center mb-6 max-w-sm">
                    完成面试后，点击下方按钮生成您的综合能力评估报告
                </p>
                <Button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg flex items-center gap-2"
                >
                    {generating ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            生成中...
                        </>
                    ) : (
                        <>
                            <Wand2 className="w-4 h-4" />
                            生成能力画像
                        </>
                    )}
                </Button>
                {error && (
                    <div className="mt-4 flex items-center gap-2 text-sm text-red-600">
                        <AlertCircle className="w-4 h-4" />
                        {error}
                    </div>
                )}
            </div>
        );
    }

    // 有数据 - 显示画像
    return (
        <div className="overflow-y-auto h-full p-6 bg-slate-50/50">
            <div className="max-w-4xl mx-auto space-y-6 pb-12">
                {/* 标题和操作栏 */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">能力评分</h2>
                        {generatedAt && (
                            <p className="text-xs text-slate-500 mt-1">
                                生成时间: {new Date(generatedAt).toLocaleString('zh-CN')}
                            </p>
                        )}
                    </div>
                    <Button
                        onClick={handleGenerate}
                        disabled={generating}
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2"
                    >
                        {generating ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                重新生成中...
                            </>
                        ) : (
                            <>
                                <RefreshCw className="w-4 h-4" />
                                重新生成
                            </>
                        )}
                    </Button>
                </div>

                {error && (
                    <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        {error}
                    </div>
                )}

                {/* 深色仪表盘区域 */}
                <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 relative overflow-hidden shadow-2xl">
                    {/* 背景装饰 - 网格 */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
                    <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-indigo-500/20 rounded-full blur-[100px]"></div>
                        <div className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] bg-purple-500/20 rounded-full blur-[100px]"></div>
                    </div>

                    {/* 背景装饰 - 中间发光 */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
                        {/* 左侧：雷达图 */}
                        <div className="flex-1 w-full max-w-md">
                            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                                    <span className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></span>
                                </div>
                                能力雷达图
                            </h3>
                            <div className="bg-slate-800/50 rounded-2xl border border-slate-700/50 p-6 backdrop-blur-md shadow-inner">
                                <AbilityRadarChart data={profile} />
                            </div>
                        </div>

                        {/* 右侧：技能标签与摘要 */}
                        <div className="flex-1 w-full flex flex-col justify-center space-y-8">
                            {profile.skill_tags && profile.skill_tags.length > 0 && (
                                <div>
                                    <h4 className="text-sm font-medium text-slate-400 mb-4 flex items-center gap-2">
                                        <Wand2 className="w-4 h-4 text-indigo-400" />
                                        核心技能图谱
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {profile.skill_tags.map((tag, index) => (
                                            <span
                                                key={index}
                                                className="px-3 py-1.5 bg-slate-800/80 text-slate-200 border border-slate-700/50 rounded-md text-sm font-medium hover:bg-indigo-500/20 hover:text-indigo-200 hover:border-indigo-500/50 transition-all cursor-default shadow-sm"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* 简短的引导文案 */}
                            <div className="bg-gradient-to-br from-indigo-900/50 to-slate-800/50 rounded-xl p-5 border border-indigo-500/20 shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-400 to-purple-500"></div>
                                <div className="flex items-start gap-4 pl-2">
                                    <div className="p-2 bg-indigo-500/20 rounded-lg">
                                        <Lightbulb className="w-5 h-5 text-indigo-300 flex-shrink-0" />
                                    </div>
                                    <p className="text-sm text-slate-300 leading-relaxed pt-1">
                                        基于面试表现，虽然您的经验年限较短，但在<strong className="text-indigo-300 font-semibold mx-1">{profile.key_strengths?.[0] || '某些领域'}</strong>展现出了不错的潜力。建议重点加强<strong className="text-indigo-300 font-semibold mx-1">{profile.key_weaknesses?.[0] || '薄弱点'}</strong>的积累。
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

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
                {((profile.key_strengths && profile.key_strengths.length > 0) ||
                    (profile.key_weaknesses && profile.key_weaknesses.length > 0)) && (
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
        </div>
    );
}
