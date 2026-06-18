"use client";

import { useState, useEffect, useRef } from "react";
import { FileText, BarChart3, Loader2, CheckCircle, AlertCircle, ChevronDown, ChevronUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { useInterviewStore } from "@/store/useInterviewStore";
import { ResumeGenerationDialog } from "./ResumeGenerationDialog";
import { ResumePreviewDialog } from "./ResumePreviewDialog";
import { ResumeProcessingView } from "./ResumeProcessingView";

import {
    analyzeResume,
    optimizeResumeStreaming,
    CompletedSession,
    ResumeAnalyzeResult,
    ResumeOptimizeResult,
    ApiConfig,
    OptimizeProgressEvent,
    OptimizeWarningEvent,
    updateGeneratedResume,
} from "@/lib/api/resume";
import { API_BASE_URL, getUserId } from "@/lib/api/config";

interface ResumeToolsProps {
    apiConfig: ApiConfig | null;
    resumeContent: string;
    onResumeChange?: (content: string) => void;
}

export function ResumeTools({ apiConfig, resumeContent, onResumeChange }: ResumeToolsProps) {
    // 输入状态
    const [localResume, setLocalResume] = useState(resumeContent);
    const [jobDescription, setJobDescription] = useState("");

    // 会话选择状态
    const [selectedSessions, setSelectedSessions] = useState<string[]>([]);
    const [includeProfile, setIncludeProfile] = useState(false);

    // 加载状态
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isOptimizing, setIsOptimizing] = useState(false);

    // 结果状态
    const [analyzeResult, setAnalyzeResult] = useState<ResumeAnalyzeResult | null>(null);
    const [optimizeResult, setOptimizeResult] = useState<ResumeOptimizeResult | null>(null);
    const [currentResultId, setCurrentResultId] = useState<number | undefined>(undefined);

    // 生成流程状态
    const [showGenerationDialog, setShowGenerationDialog] = useState(false);
    const [showPreviewDialog, setShowPreviewDialog] = useState(false);
    const [previewContent, setPreviewContent] = useState({ title: "", content: "" });
    const [previewResumeId, setPreviewResumeId] = useState<number | null>(null);

    // UI 状态
    const [activeTab, setActiveTab] = useState("analyze");
    const [showSessionPicker, setShowSessionPicker] = useState(false);
    const [optimizeProgress, setOptimizeProgress] = useState<string>("");
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const resultsBottomRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        resultsBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const {
        currentResumeResult,
        fetchCompletedSessions,
        fetchResumeResults,
        selectResumeResult,
        completedSessions: storeCompletedSessions,
        completedSessionsLoading: isLoadingSessions
    } = useInterviewStore();

    // 监听历史记录选择
    useEffect(() => {
        if (currentResumeResult) {
            // 填充数据
            setLocalResume(currentResumeResult.resume_content);
            setJobDescription(currentResumeResult.job_description || "");
            setSelectedSessions(currentResumeResult.session_ids || []);
            setIncludeProfile(currentResumeResult.include_profile || false);

            // 设置结果并切 Tab
            if (currentResumeResult.result_type === 'analyze') {
                setAnalyzeResult(currentResumeResult.result_data as ResumeAnalyzeResult);
                setOptimizeResult(null);
                setActiveTab('analyze');
            } else {
                setOptimizeResult(currentResumeResult.result_data as ResumeOptimizeResult);
                setAnalyzeResult(null);
                setActiveTab('optimize');
            }
            setCurrentResultId(currentResumeResult.id);
        } else {
            // 新建模式：清空结果和非简历输入
            setAnalyzeResult(null);
            setOptimizeResult(null);
            setCurrentResultId(undefined);

            // 重置表单状态
            setJobDescription("");
            setSelectedSessions([]);
            setIncludeProfile(false);
        }
    }, [currentResumeResult]);

    // 同步外部简历内容（仅在非查看历史记录模式下）
    useEffect(() => {
        if (!currentResumeResult) {
            setLocalResume(resumeContent);
        }
    }, [resumeContent, currentResumeResult]);

    // 加载已完成会话列表
    useEffect(() => {
        fetchCompletedSessions();
    }, [fetchCompletedSessions]);

    // 使用 store 中的 sessions 覆盖本地 sessions (为了保持向下兼容不需要修改太多渲染代码)
    const displaySessions = storeCompletedSessions;

    // 文件上传处理
    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(`${API_BASE_URL}/api/upload/resume`, {
                method: 'POST',
                headers: { 'X-User-ID': getUserId() },
                body: formData,
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail?.message || '上传失败');
            }

            const data = await response.json();
            setLocalResume(data.text_content);
            onResumeChange?.(data.text_content);
            toast.success(`已从 ${file.name} 提取简历内容`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : '文件上传失败');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleSessionToggle = (sessionId: string) => {
        setSelectedSessions((prev) => {
            if (prev.includes(sessionId)) {
                return prev.filter((id) => id !== sessionId);
            }
            if (prev.length >= 3) {
                toast.warning("最多只能选择 3 个面试记录");
                return prev;
            }
            return [...prev, sessionId];
        });
    };

    const handleAnalyze = async () => {
        if (!localResume.trim()) {
            toast.error("请输入简历内容");
            return;
        }
        if (!apiConfig) {
            toast.error("请先配置 API Key");
            return;
        }

        setIsAnalyzing(true);
        setAnalyzeResult(null);

        try {
            const response = await analyzeResume({
                resume_content: localResume,
                job_description: jobDescription || undefined,
                session_ids: selectedSessions,
                api_config: apiConfig,
            });

            if (response.success && response.result) {
                setAnalyzeResult(response.result);
                toast.success("分析完成");
                // 刷新侧边栏历史记录，完成后自动选中新记�?                await fetchResumeResults();
                if (response.result_id) {
                    selectResumeResult(response.result_id);
                }
            } else {
                toast.error(response.message || "分析失败");
            }
        } catch (error) {
            toast.error("分析失败，请重试");
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleOptimize = async () => {
        if (!localResume.trim()) {
            toast.error("请输入简历内容");
            return;
        }
        if (!jobDescription.trim()) {
            toast.error("请输入目标职位描述");
            return;
        }
        if (!apiConfig) {
            toast.error("请先配置 API Key");
            return;
        }

        setIsOptimizing(true);
        setOptimizeResult(null);
        setOptimizeProgress("正在初始化...");

        try {
            const response = await optimizeResumeStreaming(
                {
                    resume_content: localResume,
                    job_description: jobDescription,
                    session_ids: selectedSessions,
                    include_overall_profile: includeProfile,
                    api_config: apiConfig,
                },
                (event: OptimizeProgressEvent) => {
                    setOptimizeProgress(event.message);
                },
                (event: OptimizeWarningEvent) => {
                    // 显示节点失败警告
                    toast.warning(`${event.node} 分析失败`, {
                        description: "API 返回异常，部分分析结果可能不完整",
                        duration: 5000,
                    });
                }
            );

            if (response.success && response.result) {
                setOptimizeResult(response.result);
                // 如果有警告，在成功消息中提醒用户
                if (response.warnings && response.warnings.length > 0) {
                    toast.success(`优化建议生成完成（${response.warnings.length} 个节点异常）`, {
                        description: "部分专家节点返回异常，结果可能不完整",
                    });
                } else {
                    toast.success("优化建议生成完成");
                }
                // 刷新侧边栏历史记录，完成后自动选中新记录
                await fetchResumeResults();
                if (response.result_id) {
                    setCurrentResultId(response.result_id);
                    selectResumeResult(response.result_id);
                }
            } else {
                toast.error(response.message || "优化失败");
            }
        } catch (error) {
            toast.error("优化失败，请重试");
        } finally {
            setIsOptimizing(false);
            setOptimizeProgress("");
        }
    };

    const getDimensionLabel = (key: string): string => {
        const labels: Record<string, string> = {
            structure: "结构规范",
            completeness: "内容完整",
            quantification: "量化程度",
            clarity: "表达清晰",
            highlights: "亮点突出",
            job_match: "JD匹配",
        };
        return labels[key] || key;
    };

    // 渲染会话选择器
    const renderSessionPicker = () => (
        <div className="space-y-3">
            <div
                className="flex items-center justify-between cursor-pointer p-2 rounded-lg hover:bg-slate-50 transition-colors"
                onClick={() => setShowSessionPicker(!showSessionPicker)}
            >
                <Label className="cursor-pointer">关联面试记录（可选）</Label>
                <div className="flex items-center gap-2">
                    {selectedSessions.length > 0 && (
                        <span className="text-sm text-slate-500">
                            已选 {selectedSessions.length}/3
                        </span>
                    )}
                    {showSessionPicker ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
            </div>

            {showSessionPicker && (
                <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                    {isLoadingSessions ? (
                        <div className="flex items-center justify-center py-4">
                            <Loader2 className="animate-spin" size={20} />
                        </div>
                    ) : displaySessions.length === 0 ? (
                        <p className="text-sm text-slate-500 text-center py-4">
                            暂无已完成的面试记录
                        </p>
                    ) : (
                        displaySessions.map((session) => (
                            <div
                                key={session.session_id}
                                className="flex items-center gap-3 p-2 rounded hover:bg-slate-50 cursor-pointer"
                                onClick={() => handleSessionToggle(session.session_id)}
                            >
                                <Checkbox
                                    checked={selectedSessions.includes(session.session_id)}
                                    onCheckedChange={() => handleSessionToggle(session.session_id)}
                                />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{session.title}</p>
                                    <p className="text-xs text-slate-500">
                                        第{session.round_index}轮 · {session.message_count} 条消息
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );

    // 渲染空状态
    const renderEmptyState = (type: "analyze" | "optimize") => (
        <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-white/30 backdrop-blur-2xl rounded-3xl border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.08)] relative overflow-hidden group" style={{ backgroundImage: "url('/图片背景提取2.jpg')" }}>
            <div className="absolute inset-0 bg-white/50 backdrop-blur-md pointer-events-none"></div>
            {/* Decorative background gradients */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-indigo-300/20 blur-3xl pointer-events-none group-hover:bg-indigo-400/20 transition-colors duration-700"></div>
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-64 h-64 rounded-full bg-violet-300/20 blur-3xl pointer-events-none group-hover:bg-violet-400/20 transition-colors duration-700"></div>
            
            <div className="relative z-10 flex flex-col items-center">
                <div className="w-24 h-24 bg-white/70 backdrop-blur-xl rounded-3xl flex items-center justify-center mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.1)] border border-white/60 ring-1 ring-black/5 transform group-hover:scale-110 transition-transform duration-500">
                    {type === "analyze" ? 
                        <BarChart3 size={40} className="text-indigo-600 drop-shadow-md" /> : 
                        <FileText size={40} className="text-indigo-600 drop-shadow-md" />
                    }
                </div>
                <h3 className="text-2xl font-extrabold text-slate-800 mb-4 tracking-tight drop-shadow-sm">
                    {type === "analyze" ? "准备进行竞争力分析" : "马上优化你的简历"}
                </h3>
                <p className="text-base text-slate-600 max-w-md leading-relaxed font-medium drop-shadow-sm">
                    {type === "analyze"
                        ? "请在左侧填写简历内容，我们将在多维度为您评估简历竞争力。"
                        : "把你的简历和目标岗位要求填在左边，就能拿到量身定制的优化建议啦～"}
                </p>
            </div>
        </div>
    );

    // 渲染分析结果
    const renderAnalyzeResult = () => {
        if (!analyzeResult) return null;

        // 定义维度颜色映射,与 LandingPage.tsx 保持一致
        const dimensionColors: Record<string, { bar: string; text: string }> = {
            clarity: { bar: "bg-violet-500", text: "text-violet-600" },
            job_match: { bar: "bg-violet-500", text: "text-violet-600" },
            structure: { bar: "bg-indigo-500", text: "text-indigo-600" },
            highlights: { bar: "bg-indigo-500", text: "text-indigo-600" },
            completeness: { bar: "bg-fuchsia-500", text: "text-fuchsia-600" },
            quantification: { bar: "bg-fuchsia-500", text: "text-fuchsia-600" },
        };

        const radarData = Object.entries(analyzeResult.dimension_scores).map(([key, value]) => ({
            dimension: key,
            score: value.score / 10,
            label: getDimensionLabel(key),
            colors: dimensionColors[key] || { bar: "bg-indigo-500", text: "text-indigo-600" },
        }));

        return (
            <div className="space-y-6 mt-6">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2">
                            <BarChart3 size={20} />
                            竞争力分析结果
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4 mb-4">
                            <div className="text-center">
                                <div className="text-4xl font-bold text-indigo-600">
                                    {analyzeResult.overall_score.toFixed(0)}
                                </div>
                                <div className="text-sm text-slate-500">综合评分</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4">
                            {radarData.map((item) => (
                                <div key={item.dimension} className="p-3 bg-slate-50 rounded-lg">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm font-medium">{item.label}</span>
                                        <span className={`text-sm font-bold ${item.colors.text}`}>{(item.score * 10).toFixed(0)}</span>
                                    </div>
                                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full ${item.colors.bar} rounded-full transition-all`}
                                            style={{ width: `${item.score * 10}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2 text-emerald-600">
                                <CheckCircle size={16} />
                                优势
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col gap-3">
                                {analyzeResult.strengths.map((item, idx) => (
                                    <div key={idx} className="p-4 bg-emerald-50/80 text-emerald-800 rounded-xl text-sm leading-relaxed border border-emerald-100/50 shadow-sm">
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2 text-amber-600">
                                <AlertCircle size={16} />
                                待改进
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col gap-3">
                                {analyzeResult.weaknesses.map((item, idx) => (
                                    <div key={idx} className="p-4 bg-amber-50/80 text-amber-800 rounded-xl text-sm leading-relaxed border border-amber-100/50 shadow-sm">
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base font-bold text-slate-900">智能优化建议</CardTitle>
                        <p className="text-xs text-slate-500 mt-1">
                            不只是指出问题，更提供具体可行的修改方案。P1/P2 优先级划分，让优化有的放矢。
                        </p>
                    </CardHeader>
                    <CardContent>
                        <div className="bg-[#0f172a] rounded-xl p-4 space-y-3">
                            {analyzeResult.priority_improvements.map((item, idx) => {
                                // 解析内容: 预期格式 "P1 标题 内容"
                                const match = item.match(/^(P\d+)\s+(.+?)[:：]?\s+(.+)$/);
                                let priority = match ? match[1] : `P${idx + 1}`;
                                let title = match ? match[2] : "优化点";
                                let content = match ? match[3] : item;

                                // 处理 fallback 情况: 如果没匹配上但以 P数字 开头
                                if (!match && /^(P\d+)/.test(item)) {
                                    const parts = item.split(' ');
                                    if (parts.length > 1) {
                                        priority = parts[0];
                                        content = item.substring(parts[0].length).trim();
                                        // 尝试提取标题 (假设第二部分是标题，之后是内容)
                                        if (parts.length > 2) {
                                            title = parts[1];
                                            content = item.substring(parts[0].length + parts[1].length + 2).trim();
                                        }
                                    }
                                }

                                const isP1 = priority === 'P1';

                                return (
                                    <div key={idx} className="bg-[#1e293b] rounded-lg p-3 border border-slate-700">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className={`
                                                px-1.5 py-0.5 rounded text-xs font-bold
                                                ${isP1
                                                    ? 'bg-red-500/20 text-red-400'
                                                    : 'bg-amber-500/20 text-amber-400'}
                                            `}>
                                                {priority}
                                            </span>
                                            <span className="text-sm font-bold text-white">
                                                {title}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 leading-relaxed">
                                            {content}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {analyzeResult.interview_insights && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">面试洞察</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-slate-600">{analyzeResult.interview_insights}</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        );
    };

    // 渲染优化结果
    const renderOptimizeResult = () => {
        if (!optimizeResult) return null;

        return (
            <div className="space-y-6 mt-6">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <FileText size={20} />
                                优化建议
                            </div>
                            <Button
                                size="sm"
                                className="h-9 text-sm font-medium bg-gradient-to-r from-indigo-500 to-emerald-500 hover:from-indigo-600 hover:to-emerald-600 text-white shadow-md hover:shadow-lg transition-all px-4"
                                onClick={scrollToBottom}
                            >
                                向下滑直接生成
                            </Button>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-8 mb-4">
                            <div className="text-center">
                                <div className="text-3xl font-bold text-indigo-600">
                                    {optimizeResult.match_score.toFixed(0)}%
                                </div>
                                <div className="text-sm text-slate-500">JD 匹配度</div>
                            </div>
                            <div className="text-center">
                                <div className="text-3xl font-bold text-emerald-600">
                                    {optimizeResult.hr_pass_rate.toFixed(0)}%
                                </div>
                                <div className="text-sm text-slate-500">HR 通过率</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">关键改进点</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {optimizeResult.key_improvements.slice(0, 5).map((item, idx) => (
                                <div key={idx} className="border-l-2 border-indigo-500 pl-3">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                                            优先级 {item.priority}
                                        </span>
                                        <span className="text-sm font-medium">{item.area}</span>
                                    </div>
                                    <p className="text-sm text-slate-500">{item.issue}</p>
                                    <p className="text-sm mt-1">{item.action}</p>
                                    {item.example && (
                                        <div className="mt-2 p-2 bg-slate-50 rounded text-xs">
                                            <span className="font-medium">示例：</span>{item.example}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {optimizeResult.keyword_analysis && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">关键词分析</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {optimizeResult.keyword_analysis.missing.length > 0 && (
                                <div>
                                    <p className="text-xs text-amber-600 mb-1">缺失的关键词</p>
                                    <div className="flex flex-wrap gap-2">
                                        {optimizeResult.keyword_analysis.missing.map((item, idx) => (
                                            <span key={idx} className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs">
                                                {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {optimizeResult.keyword_analysis.matched.length > 0 && (
                                <div>
                                    <p className="text-xs text-emerald-600 mb-1">已匹配的关键词</p>
                                    <div className="flex flex-wrap gap-2">
                                        {optimizeResult.keyword_analysis.matched.map((item, idx) => (
                                            <span key={idx} className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs">
                                                {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {optimizeResult.interview_insights && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">面试洞察</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-slate-600">{optimizeResult.interview_insights}</p>
                        </CardContent>
                    </Card>
                )}

                {/* 生成简历按钮 */}
                <div className="pt-4 border-t" ref={resultsBottomRef}>
                    <Button
                        onClick={() => setShowGenerationDialog(true)}
                        className="w-full bg-gradient-to-r from-indigo-500 to-emerald-500 hover:from-indigo-600 hover:to-emerald-600 text-white"
                        size="lg"
                    >
                        <FileText className="w-5 h-5 mr-2" />
                        生成优化简历
                    </Button>
                    <p className="text-xs text-slate-500 text-center mt-2">
                        根据优化建议，自动生成完整简历
                    </p>
                </div>
            </div>
        );
    };

    return (
        <div className="h-full flex flex-col">
            <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md"
                onChange={handleFileUpload}
                className="hidden"
                id="resume-upload"
            />
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
                <TabsList className="grid w-full grid-cols-2 mb-4 shrink-0">
                    <TabsTrigger value="analyze">
                        <BarChart3 size={16} className="mr-2" />
                        竞争力分析
                    </TabsTrigger>
                    <TabsTrigger value="optimize">
                        <FileText size={16} className="mr-2" />
                        内容优化
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="analyze" className="flex-1 overflow-hidden data-[state=active]:flex flex-col min-h-0 mt-0">
                    <div className="grid lg:grid-cols-12 gap-6 h-full min-h-0">
                        {/* 左侧输入区 */}
                        <div className="lg:col-span-5 h-full overflow-hidden flex flex-col bg-white/70 backdrop-blur-2xl rounded-3xl border border-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.06)] min-h-0 relative group">
                            {/* Fixed Header */}
                            <div className="p-6 border-b border-slate-100/60 flex items-center justify-between shrink-0 bg-white/50 backdrop-blur-xl">
                                <Label className="text-lg font-bold text-slate-800 tracking-tight">配置分析信息</Label>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="h-9 bg-white/90 hover:bg-indigo-50 hover:text-indigo-600 border-slate-200 hover:border-indigo-300 transition-all rounded-xl shadow-sm px-4"
                                >
                                    {isUploading ? (
                                        <>
                                            <Loader2 className="animate-spin mr-1.5" size={14} />
                                            <span className="text-xs font-medium">上传中...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Upload size={14} className="mr-1.5" />
                                            <span className="text-xs font-medium">导入简历</span>
                                        </>
                                    )}
                                </Button>
                            </div>

                            {/* Scrollable Content */}
                            <div className="flex-1 overflow-hidden relative min-h-0">
                                <ScrollArea className="h-full">
                                    <div className="p-5 space-y-6 pb-24">
                                        {/* 简历内容 */}
                                        <div className="space-y-2 flex flex-col group/item">
                                            <div className="flex items-center justify-between mb-1">
                                                <Label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                                    <div className="w-2 h-5 bg-gradient-to-b from-indigo-400 to-indigo-600 rounded-full shadow-sm"></div>
                                                    简历纯文本内容
                                                </Label>
                                            </div>
                                            <div className="relative">
                                                <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent rounded-xl pointer-events-none z-10 h-6"></div>
                                                <Textarea
                                                    placeholder="粘贴您的简历内容，或点击上方「导入简历」上传文件自动解析..."
                                                    value={localResume}
                                                    onChange={(e) => {
                                                        setLocalResume(e.target.value);
                                                        onResumeChange?.(e.target.value);
                                                    }}
                                                    className="h-[250px] focus:h-[400px] transition-all duration-500 resize-none border-slate-200/80 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 bg-white/60 hover:bg-white/90 backdrop-blur-sm font-mono text-sm leading-relaxed p-4 rounded-2xl shadow-inner shadow-slate-100/50"
                                                />
                                            </div>
                                        </div>

                                        {/* JD 内容 */}
                                        <div className="space-y-2 group/item">
                                            <div className="flex items-center justify-between mb-1">
                                                <Label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                                    <div className="w-2 h-5 bg-gradient-to-b from-violet-400 to-violet-600 rounded-full shadow-sm"></div>
                                                    目标职位描述 <span className="text-xs text-slate-500 font-medium bg-slate-200/50 px-2 py-0.5 rounded-md ml-2 border border-slate-200">可选</span>
                                                </Label>
                                            </div>
                                            <Textarea
                                                placeholder="输入目标职位的 JD，AI将基于此分析您的匹配度和竞争力..."
                                                value={jobDescription}
                                                onChange={(e) => setJobDescription(e.target.value)}
                                                className="h-[120px] focus:h-[200px] transition-all duration-500 resize-none border-slate-200/80 focus:border-violet-400 focus:ring-4 focus:ring-violet-50 bg-white/60 hover:bg-white/90 backdrop-blur-sm text-sm p-4 rounded-2xl shadow-inner shadow-slate-100/50"
                                            />
                                        </div>

                                        {/* Session Picker */}
                                        <div className="bg-white/60 backdrop-blur-sm rounded-2xl border border-slate-100/80 p-2 hover:shadow-md transition-all duration-300">
                                            {renderSessionPicker()}
                                        </div>
                                    </div>
                                </ScrollArea>

                                {/* Fixed Footer overlay with blur */}
                                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white/95 to-transparent pt-16 z-10 rounded-b-3xl">
                                    <Button
                                        onClick={handleAnalyze}
                                        disabled={isAnalyzing || !localResume.trim() || !apiConfig}
                                        className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 h-14 text-base font-bold shadow-[0_8px_20px_rgba(13,148,136,0.3)] transition-all rounded-2xl hover:-translate-y-1 disabled:translate-y-0 text-white"
                                    >
                                        {isAnalyzing ? (
                                            <>
                                                <Loader2 className="animate-spin mr-2" size={18} />
                                                正在深度分析中...
                                            </>
                                        ) : (
                                            <>
                                                <BarChart3 size={18} className="mr-2" />
                                                开始竞争力分析
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* 右侧结果区 */}
                        <div className="lg:col-span-7 h-full overflow-hidden flex flex-col min-h-0">
                            {isAnalyzing ? (
                                <ResumeProcessingView type="analyze" />
                            ) : analyzeResult ? (
                                <ScrollArea className="h-full pr-4">
                                    <div className="pb-4">
                                        {renderAnalyzeResult()}
                                    </div>
                                </ScrollArea>
                            ) : (
                                renderEmptyState("analyze")
                            )}
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="optimize" className="flex-1 overflow-hidden data-[state=active]:flex flex-col min-h-0 mt-0">
                    <div className="grid lg:grid-cols-12 gap-6 h-full min-h-0">
                        {/* 左侧输入区 */}
                        <div className="lg:col-span-5 h-full overflow-hidden flex flex-col bg-white/70 backdrop-blur-2xl rounded-3xl border border-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.06)] min-h-0 relative group">
                            {/* Fixed Header */}
                            <div className="p-6 border-b border-slate-100/60 flex items-center justify-between shrink-0 bg-white/50 backdrop-blur-xl">
                                <Label className="text-lg font-bold text-slate-800 tracking-tight">配置优化信息</Label>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="h-9 bg-white/90 hover:bg-indigo-50 hover:text-indigo-600 border-slate-200 hover:border-indigo-300 transition-all rounded-xl shadow-sm px-4"
                                >
                                    {isUploading ? (
                                        <>
                                            <Loader2 className="animate-spin mr-1.5" size={14} />
                                            <span className="text-xs font-medium">上传中...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Upload size={14} className="mr-1.5" />
                                            <span className="text-xs font-medium">导入简历</span>
                                        </>
                                    )}
                                </Button>
                            </div>

                            {/* Scrollable Content */}
                            <div className="flex-1 overflow-hidden relative min-h-0">
                                <ScrollArea className="h-full">
                                    <div className="p-5 space-y-6 pb-24">
                                        {/* 简历内容 */}
                                        <div className="space-y-2 flex flex-col group/item">
                                            <div className="flex items-center justify-between mb-1">
                                                <Label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                                    <div className="w-2 h-5 bg-gradient-to-b from-indigo-400 to-indigo-600 rounded-full shadow-sm"></div>
                                                    简历纯文本内容
                                                </Label>
                                            </div>
                                            <div className="relative">
                                                <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent rounded-xl pointer-events-none z-10 h-6"></div>
                                                <Textarea
                                                    placeholder="粘贴您的简历内容，或点击上方「导入简历」上传文件自动解析..."
                                                    value={localResume}
                                                    onChange={(e) => {
                                                        setLocalResume(e.target.value);
                                                        onResumeChange?.(e.target.value);
                                                    }}
                                                    className="h-[250px] focus:h-[400px] transition-all duration-500 resize-none border-slate-200/80 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 bg-white/60 hover:bg-white/90 backdrop-blur-sm font-mono text-sm leading-relaxed p-4 rounded-2xl shadow-inner shadow-slate-100/50"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2 group/item">
                                            <div className="flex items-center justify-between mb-1">
                                                <Label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                                    <div className="w-2 h-5 bg-gradient-to-b from-violet-400 to-violet-600 rounded-full shadow-sm"></div>
                                                    目标职位描述 <span className="text-red-500 font-bold ml-1">*</span>
                                                </Label>
                                            </div>
                                            <Textarea
                                                placeholder="输入目标职位的 JD，AI将基于此重写和优化您的经历..."
                                                value={jobDescription}
                                                onChange={(e) => setJobDescription(e.target.value)}
                                                className="h-[120px] focus:h-[200px] transition-all duration-500 resize-none border-slate-200/80 focus:border-violet-400 focus:ring-4 focus:ring-violet-50 bg-white/60 hover:bg-white/90 backdrop-blur-sm text-sm p-4 rounded-2xl shadow-inner shadow-slate-100/50"
                                            />
                                        </div>

                                        <div className="bg-white/60 backdrop-blur-sm rounded-2xl border border-slate-100/80 p-2 hover:shadow-md transition-all duration-300">
                                            {renderSessionPicker()}
                                        </div>

                                        <div 
                                            className="flex items-center justify-between p-5 border border-slate-200/60 rounded-2xl hover:border-indigo-300 hover:bg-indigo-50/40 bg-white/60 backdrop-blur-sm cursor-pointer select-none transition-all duration-300 shadow-sm mt-4" 
                                            onClick={() => setIncludeProfile(!includeProfile)}
                                        >
                                            <Label htmlFor="include-profile" className="cursor-pointer flex flex-col gap-1.5 pointer-events-none">
                                                <span className="font-bold text-slate-800">包含综合能力画像</span>
                                                <span className="text-xs text-slate-500 font-medium">提取历史面试表现，使优化更真实丰富</span>
                                            </Label>
                                            <Switch
                                                id="include-profile"
                                                checked={includeProfile}
                                                onCheckedChange={setIncludeProfile}
                                                className="data-[state=checked]:bg-indigo-500"
                                            />
                                        </div>
                                    </div>
                                </ScrollArea>

                                {/* Fixed Footer overlay with blur */}
                                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white/95 to-transparent pt-16 z-10 rounded-b-3xl">
                                    <Button
                                        onClick={handleOptimize}
                                        disabled={isOptimizing || !localResume.trim() || !jobDescription.trim() || !apiConfig}
                                        className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 h-14 text-base font-bold shadow-[0_8px_20px_rgba(13,148,136,0.3)] transition-all rounded-2xl hover:-translate-y-1 disabled:translate-y-0 text-white"
                                    >
                                        {isOptimizing ? (
                                            <>
                                                <Loader2 className="animate-spin mr-2" size={18} />
                                                {optimizeProgress || "正在生成优化建议..."}
                                            </>
                                        ) : (
                                            <>
                                                <FileText size={18} className="mr-2" />
                                                生成内容优化建议
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* 右侧结果区 */}
                        <div className="lg:col-span-7 h-full overflow-hidden flex flex-col min-h-0">
                            {isOptimizing ? (
                                <ResumeProcessingView type="optimize" message={optimizeProgress} />
                            ) : optimizeResult ? (
                                <ScrollArea className="h-full pr-4">
                                    <div className="pb-4">
                                        {renderOptimizeResult()}
                                    </div>
                                </ScrollArea>
                            ) : (
                                renderEmptyState("optimize")
                            )}
                        </div>
                    </div>
                </TabsContent>
            </Tabs>

            {/* Dialogs */}
            {apiConfig && optimizeResult && (
                <ResumeGenerationDialog
                    isOpen={showGenerationDialog}
                    onClose={() => setShowGenerationDialog(false)}
                    resumeContent={localResume}
                    jobDescription={jobDescription}
                    optimizationResult={optimizeResult}
                    optimizationResultId={currentResultId}
                    apiConfig={apiConfig}
                    onSuccess={(id, title, content) => {
                        setPreviewContent({ title, content });
                        setPreviewResumeId(id);
                        setShowPreviewDialog(true);
                        // 刷新已生成列�?                        useInterviewStore.getState().fetchGeneratedResumes?.();
                    }}
                />
            )}

            <ResumePreviewDialog
                isOpen={showPreviewDialog}
                onClose={() => setShowPreviewDialog(false)}
                title={previewContent.title}
                content={previewContent.content}
                onContentChange={async (newContent) => {
                    setPreviewContent(prev => ({ ...prev, content: newContent }));
                    if (previewResumeId) {
                        await updateGeneratedResume(previewResumeId, newContent);
                        useInterviewStore.getState().fetchGeneratedResumes?.();
                    }
                }}
            />
        </div>
    );
}
