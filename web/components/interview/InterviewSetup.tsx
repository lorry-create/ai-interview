"use client";

import { useState } from "react";
import { Upload, FileText, Loader2, AlertCircle, BrainCircuit, Maximize2, MessageSquare, Headphones, ChevronRight, ChevronLeft, Building, FileSignature, Briefcase, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type InterviewMode = "text" | "voice";

interface InterviewSetupProps {
    resume: { original_name: string; content?: string } | null;
    onUploadResume: (file: File) => Promise<void>;
    jobDescription: string;
    onJobDescriptionChange: (value: string) => void;
    companyInfo: string;
    onCompanyInfoChange: (value: string) => void;
    interviewerPersonality: 'pressure' | 'friendly' | 'guidance';
    onInterviewerPersonalityChange: (value: 'pressure' | 'friendly' | 'guidance') => void;
    maxQuestions: number;
    onMaxQuestionsChange: (value: number) => void;
    isLoading: boolean;
    hasApiConfig: boolean;
    onStartInterview: (mode: InterviewMode) => Promise<void>;
    onConfigureApi: () => void;
    hasVoiceConfig?: boolean;
}

export function InterviewSetup({
    resume,
    onUploadResume,
    jobDescription,
    onJobDescriptionChange,
    companyInfo,
    onCompanyInfoChange,
    interviewerPersonality,
    onInterviewerPersonalityChange,
    maxQuestions,
    onMaxQuestionsChange,
    isLoading,
    hasApiConfig,
    onStartInterview,
    onConfigureApi,
    hasVoiceConfig = false
}: InterviewSetupProps) {
    const [isJobDialogOpen, setIsJobDialogOpen] = useState(false);
    const [tempJobDescription, setTempJobDescription] = useState("");
    const [selectedMode, setSelectedMode] = useState<InterviewMode>("text");
    
    // Multi-step state
    const [currentStep, setCurrentStep] = useState(1);
    const totalSteps = 5;

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            await onUploadResume(e.target.files[0]);
            // Automatically move to next step after successful upload (simulated by timeout or just directly since state will update)
            setTimeout(() => {
                if (currentStep === 1) setCurrentStep(2);
            }, 500);
        }
    };

    const handleOpenJobDialog = () => {
        setTempJobDescription(jobDescription);
        setIsJobDialogOpen(true);
    };

    const handleSaveJobDescription = () => {
        onJobDescriptionChange(tempJobDescription);
        setIsJobDialogOpen(false);
    };

    const handleStartInterview = async () => {
        await onStartInterview(selectedMode);
    };

    const nextStep = () => {
        if (currentStep < totalSteps) setCurrentStep(prev => prev + 1);
    };

    const prevStep = () => {
        if (currentStep > 1) setCurrentStep(prev => prev - 1);
    };

    const canProceed = () => {
        if (currentStep === 1) return !!resume;
        if (currentStep === 2) return !!jobDescription.trim();
        return true;
    };

    // Render Steps Indicator
    const renderStepper = () => (
        <div className="mb-8">
            <div className="flex items-center justify-between relative">
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-100 rounded-full z-0"></div>
                <div 
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-indigo-500 rounded-full z-0 transition-all duration-500 ease-in-out"
                    style={{ width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%` }}
                ></div>
                
                {[
                    { step: 1, icon: <FileSignature className="w-4 h-4" />, label: "简历" },
                    { step: 2, icon: <Briefcase className="w-4 h-4" />, label: "岗位" },
                    { step: 3, icon: <Building className="w-4 h-4" />, label: "公司" },
                    { step: 4, icon: <MessageSquare className="w-4 h-4" />, label: "面试官" },
                    { step: 5, icon: <Settings2 className="w-4 h-4" />, label: "设置" }
                ].map((s) => (
                    <div key={s.step} className="relative z-10 flex flex-col items-center gap-2">
                        <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 shadow-sm",
                            currentStep > s.step ? "bg-indigo-500 border-indigo-500 text-white" :
                            currentStep === s.step ? "bg-white border-indigo-500 text-indigo-600 ring-4 ring-indigo-50" :
                            "bg-white border-slate-200 text-slate-400"
                        )}>
                            {s.icon}
                        </div>
                        <span className={cn(
                            "text-xs font-medium absolute -bottom-6 w-max text-center transition-colors",
                            currentStep >= s.step ? "text-indigo-700" : "text-slate-400"
                        )}>
                            {s.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <>
            <div className="bg-white rounded-2xl shadow-xl border border-slate-100/50 p-6 sm:p-8 max-w-2xl mx-auto w-full relative overflow-hidden">
                {/* Decorative background element */}
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-indigo-50/50 blur-3xl pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-64 h-64 rounded-full bg-violet-50/50 blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl font-bold text-slate-900 mb-2">定制您的面试体验</h2>
                        <p className="text-sm text-slate-500">只需几步配置，即可开启专属AI模拟面试</p>
                    </div>

                    {renderStepper()}

                    <div className="mt-12 mb-8 min-h-[220px]">
                        {/* Step 1: 上传简历 */}
                        {currentStep === 1 && (
                            <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                                <div className="text-center space-y-2 mb-6">
                                    <h3 className="text-lg font-semibold text-slate-800">上传您的简历</h3>
                                    <p className="text-sm text-slate-500">AI将根据您的过往经历生成针对性的面试问题</p>
                                </div>
                                <div className="relative group cursor-pointer">
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,.txt,.md"
                                        onChange={handleFileUpload}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    />
                                    <div className={cn(
                                        "w-full h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-4 transition-all duration-300",
                                        resume
                                            ? "border-indigo-400 bg-indigo-50/50 text-indigo-700"
                                            : "border-slate-200 bg-slate-50/50 text-slate-500 group-hover:border-indigo-400 group-hover:bg-indigo-50/30"
                                    )}>
                                        {isLoading ? (
                                            <div className="flex flex-col items-center gap-3">
                                                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                                                <span className="text-sm font-medium">正在解析简历...</span>
                                            </div>
                                        ) : resume ? (
                                            <div className="flex flex-col items-center gap-3 text-center px-4">
                                                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                                                    <FileText className="w-6 h-6 text-indigo-600" />
                                                </div>
                                                <span className="font-semibold text-base line-clamp-1">{resume.original_name}</span>
                                                <span className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-medium">已成功上传，点击可重新上传</span>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-14 h-14 bg-white shadow-sm border border-slate-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                                    <Upload className="w-6 h-6 text-indigo-500" />
                                                </div>
                                                <div className="text-center">
                                                    <p className="font-medium text-slate-700">点击或拖拽上传简历</p>
                                                    <p className="text-xs text-slate-400 mt-1">支持 PDF, Word, TXT, MD 格式</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: 职位描述 */}
                        {currentStep === 2 && (
                            <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                                <div className="text-center space-y-2 mb-6">
                                    <h3 className="text-lg font-semibold text-slate-800">明确目标岗位</h3>
                                    <p className="text-sm text-slate-500">选择一个岗位或自定义岗位要求，让AI面试官的问题更贴合实际要求</p>
                                </div>
                                
                                {/* 岗位卡片选择 */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {[
                                        {
                                            title: "Python 算法工程师",
                                            description: "【岗位名称】Python 算法工程师\n【工作经验】3-5年\n【技术要求】\n1. 精通 Python 编程语言，熟悉常用数据结构和算法\n2. 有机器学习、深度学习相关项目经验\n3. 熟悉 TensorFlow、PyTorch 等深度学习框架\n4. 具备良好的数学基础，熟悉概率论、线性代数等\n5. 有大规模数据处理和模型优化经验\n【岗位职责】\n- 负责算法模型的设计、开发和优化\n- 与业务团队合作，解决实际业务问题\n- 跟踪前沿算法研究，应用到实际项目中",
                                            icon: "🐍"
                                        },
                                        {
                                            title: "Java 后端工程师",
                                            description: "【岗位名称】Java 后端工程师\n【工作经验】3-5年\n【技术要求】\n1. 精通 Java 编程语言，熟悉 JVM 原理\n2. 熟练掌握 Spring Boot、Spring Cloud 等微服务框架\n3. 熟悉 MySQL、Redis 等数据库和缓存技术\n4. 有高并发、高可用系统设计经验\n5. 熟悉 DevOps 流程和容器化技术\n【岗位职责】\n- 负责后端服务的设计、开发和维护\n- 优化系统性能，提高系统稳定性\n- 参与技术架构设计和技术选型",
                                            icon: "☕"
                                        },
                                        {
                                            title: "前端工程师",
                                            description: "【岗位名称】前端工程师\n【工作经验】2-4年\n【技术要求】\n1. 精通 HTML、CSS、JavaScript 等前端基础技术\n2. 熟练掌握 React、Vue 等主流前端框架\n3. 熟悉 TypeScript、Webpack 等前端工程化工具\n4. 有响应式设计和移动端开发经验\n5. 了解 Node.js 开发\n【岗位职责】\n- 负责前端页面的设计和开发\n- 优化用户体验，提高页面性能\n- 与后端团队协作，完成前后端联调",
                                            icon: "🖥️"
                                        },
                                        {
                                            title: "数据工程师",
                                            description: "【岗位名称】数据工程师\n【工作经验】3-5年\n【技术要求】\n1. 熟悉 Hadoop、Spark 等大数据处理框架\n2. 精通 SQL，熟悉 Hive、HBase 等数据存储技术\n3. 有数据仓库设计和ETL开发经验\n4. 熟悉 Python、Scala 等编程语言\n5. 了解数据建模和数据治理\n【岗位职责】\n- 负责数据仓库的设计和维护\n- 开发和优化 ETL 流程\n- 为业务团队提供数据支持和分析",
                                            icon: "📊"
                                        }
                                    ].map((job, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            onClick={() => onJobDescriptionChange(job.description)}
                                            className={cn(
                                                "p-5 rounded-2xl border-2 transition-all text-left flex flex-col gap-3 group",
                                                jobDescription === job.description
                                                    ? "border-indigo-500 bg-indigo-50/30 ring-4 ring-indigo-50"
                                                    : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/10"
                                            )}
                                        >
                                            <div className="text-2xl mb-1">{job.icon}</div>
                                            <h4 className={cn(
                                                "font-semibold text-base mb-1",
                                                jobDescription === job.description ? "text-indigo-800" : "text-slate-700"
                                            )}>{job.title}</h4>
                                            <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                                                {job.description.split('\n').slice(0, 3).join('\n')}
                                            </p>
                                            {jobDescription === job.description && (
                                                <div className="mt-2 w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center shadow-sm self-end">
                                                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                                
                                {/* 自定义岗位选项 */}
                                <div
                                    onClick={handleOpenJobDialog}
                                    className="relative group cursor-pointer"
                                >
                                    <div className={cn(
                                        "w-full rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 transition-all duration-300",
                                        "hover:border-indigo-400 hover:shadow-md",
                                        "flex flex-col items-center justify-center text-center gap-3"
                                    )}>
                                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-slate-400 shadow-sm">
                                            <Settings2 className="w-5 h-5" />
                                        </div>
                                        <h4 className="font-semibold text-slate-700">自定义岗位要求</h4>
                                        <p className="text-slate-400 text-sm">如果上面的岗位不符合您的需求，可以自定义详细的岗位要求</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: 公司信息 */}
                        {currentStep === 3 && (
                            <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                                <div className="text-center space-y-2 mb-6">
                                    <h3 className="text-lg font-semibold text-slate-800">目标公司背景 <span className="text-xs font-normal bg-slate-100 text-slate-500 px-2 py-1 rounded-md ml-2 align-middle">选填</span></h3>
                                    <p className="text-sm text-slate-500">提供公司信息，让AI模拟特定企业文化和业务场景的提问风格</p>
                                </div>
                                
                                <div className="relative">
                                    <div className="absolute left-4 top-3.5 text-slate-400">
                                        <Building className="w-5 h-5" />
                                    </div>
                                    <input
                                        type="text"
                                        value={companyInfo}
                                        onChange={(e) => onCompanyInfoChange(e.target.value)}
                                        className="w-full rounded-xl border-2 border-slate-200 bg-white pl-12 pr-4 py-3.5 text-sm transition-all focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 focus:outline-none hover:border-slate-300"
                                        placeholder="例如：某一线大厂、电商领域、跨国企业等..."
                                    />
                                </div>
                                
                                <div className="bg-violet-50/50 rounded-xl p-4 border border-violet-100 flex gap-3">
                                    <div className="text-violet-500 mt-0.5"><BrainCircuit className="w-5 h-5"/></div>
                                    <p className="text-sm text-violet-800 leading-relaxed">
                                        小提示：如果您准备面试字节跳动，输入"字节跳动"，AI会更倾向于考察底层原理和算法；如果是外企，则可能会考察英文沟通或跨时区协作能力。
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Step 4: 面试官选择 */}
                        {currentStep === 4 && (
                            <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                                <div className="text-center space-y-2 mb-6">
                                    <h3 className="text-lg font-semibold text-slate-800">选择面试官性格</h3>
                                    <p className="text-sm text-slate-500">不同性格的面试官会有不同的提问风格和反馈方式</p>
                                </div>
                                
                                <div className="grid grid-cols-1 gap-4">
                                    {/* 压力型 */}
                                    <button
                                        type="button"
                                        onClick={() => onInterviewerPersonalityChange('pressure')}
                                        className={cn(
                                            "p-5 rounded-2xl border-2 transition-all text-left flex gap-4 group",
                                            interviewerPersonality === 'pressure'
                                                ? "border-red-500 bg-red-50/30 ring-4 ring-red-50"
                                                : "border-slate-200 bg-white hover:border-red-200 hover:bg-red-50/10"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-12 h-12 rounded-xl flex items-center justify-center transition-colors",
                                            interviewerPersonality === 'pressure' ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-500 group-hover:bg-red-50"
                                        )}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 10h6"/><path d="M9 14h6"/><path d="M12 18h.01"/><circle cx="12" cy="8" r="1"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="m4.93 19.07-1.41 1.41"/><path d="m17.66 6.34-1.41 1.41"/></svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className={cn(
                                                "font-semibold text-base mb-1",
                                                interviewerPersonality === 'pressure' ? "text-red-800" : "text-slate-700"
                                            )}>压力型面试官</h4>
                                            <p className="text-xs text-slate-500 leading-relaxed">严格、直接、挑战性问题，注重技术深度和细节</p>
                                        </div>
                                        {interviewerPersonality === 'pressure' && (
                                            <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center shadow-sm">
                                                <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                        )}
                                    </button>

                                    {/* 温和型 */}
                                    <button
                                        type="button"
                                        onClick={() => onInterviewerPersonalityChange('friendly')}
                                        className={cn(
                                            "p-5 rounded-2xl border-2 transition-all text-left flex gap-4 group",
                                            interviewerPersonality === 'friendly'
                                                ? "border-emerald-500 bg-emerald-50/30 ring-4 ring-emerald-50"
                                                : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/10"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-12 h-12 rounded-xl flex items-center justify-center transition-colors",
                                            interviewerPersonality === 'friendly' ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500 group-hover:bg-emerald-50"
                                        )}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/></svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className={cn(
                                                "font-semibold text-base mb-1",
                                                interviewerPersonality === 'friendly' ? "text-emerald-800" : "text-slate-700"
                                            )}>温和型面试官</h4>
                                            <p className="text-xs text-slate-500 leading-relaxed">友好、鼓励、支持性问题，注重整体表现和沟通能力</p>
                                        </div>
                                        {interviewerPersonality === 'friendly' && (
                                            <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm">
                                                <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                        )}
                                    </button>

                                    {/* 引导型 */}
                                    <button
                                        type="button"
                                        onClick={() => onInterviewerPersonalityChange('guidance')}
                                        className={cn(
                                            "p-5 rounded-2xl border-2 transition-all text-left flex gap-4 group",
                                            interviewerPersonality === 'guidance'
                                                ? "border-violet-500 bg-violet-50/30 ring-4 ring-violet-50"
                                                : "border-slate-200 bg-white hover:border-violet-200 hover:bg-violet-50/10"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-12 h-12 rounded-xl flex items-center justify-center transition-colors",
                                            interviewerPersonality === 'guidance' ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-500 group-hover:bg-violet-50"
                                        )}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className={cn(
                                                "font-semibold text-base mb-1",
                                                interviewerPersonality === 'guidance' ? "text-violet-800" : "text-slate-700"
                                            )}>引导型面试官</h4>
                                            <p className="text-xs text-slate-500 leading-relaxed">启发、提问、引导思考，注重解决问题的思路和方法</p>
                                        </div>
                                        {interviewerPersonality === 'guidance' && (
                                            <div className="w-6 h-6 rounded-full bg-violet-500 flex items-center justify-center shadow-sm">
                                                <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 5: 偏好设置 */}
                        {currentStep === 5 && (
                            <div className="space-y-8 animate-in slide-in-from-right-8 fade-in duration-300">
                                <div className="text-center space-y-2 mb-2">
                                    <h3 className="text-lg font-semibold text-slate-800">最后一步：偏好设置</h3>
                                    <p className="text-sm text-slate-500">选择您最舒服的面试方式</p>
                                </div>

                                {/* 问题数量 */}
                                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
                                    <label className="text-sm font-semibold text-slate-700 flex items-center justify-between mb-4">
                                        <span>面试题目数量</span>
                                        <span className="text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">{maxQuestions} 题</span>
                                    </label>
                                    <div className="flex items-center gap-4">
                                        <span className="text-xs text-slate-400 font-medium">3题</span>
                                        <input
                                            type="range"
                                            min="3"
                                            max="10"
                                            step="1"
                                            value={maxQuestions}
                                            onChange={(e) => onMaxQuestionsChange(parseInt(e.target.value))}
                                            className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                        />
                                        <span className="text-xs text-slate-400 font-medium">10题</span>
                                    </div>
                                </div>

                                {/* 面试模式 */}
                                <div>
                                    <label className="text-sm font-semibold text-slate-700 block mb-4">面试交互模式</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedMode("text")}
                                            className={cn(
                                                "relative p-4 rounded-2xl border-2 transition-all text-left flex flex-col gap-3 group",
                                                selectedMode === "text"
                                                    ? "border-indigo-500 bg-indigo-50/30 ring-4 ring-indigo-50"
                                                    : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                                            )}
                                        >
                                            <div className={cn(
                                                "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                                                selectedMode === "text" ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                                            )}>
                                                <MessageSquare className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className={cn(
                                                    "font-semibold text-base mb-1",
                                                    selectedMode === "text" ? "text-indigo-800" : "text-slate-700"
                                                )}>文字交流</h4>
                                                <p className="text-xs text-slate-500 leading-relaxed">节奏更可控，适合整理思路</p>
                                            </div>
                                            {selectedMode === "text" && (
                                                <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center shadow-sm">
                                                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => hasVoiceConfig && setSelectedMode("voice")}
                                            disabled={!hasVoiceConfig}
                                            className={cn(
                                                "relative p-4 rounded-2xl border-2 transition-all text-left flex flex-col gap-3 group",
                                                !hasVoiceConfig && "opacity-60 cursor-not-allowed",
                                                selectedMode === "voice"
                                                    ? "border-fuchsia-500 bg-fuchsia-50/30 ring-4 ring-fuchsia-50"
                                                    : "border-slate-200 bg-white hover:border-fuchsia-200 hover:bg-slate-50"
                                            )}
                                        >
                                            <div className={cn(
                                                "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                                                selectedMode === "voice" ? "bg-fuchsia-100 text-fuchsia-600" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                                            )}>
                                                <Headphones className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className={cn(
                                                    "font-semibold text-base mb-1",
                                                    selectedMode === "voice" ? "text-fuchsia-800" : "text-slate-700"
                                                )}>语音连线</h4>
                                                <p className="text-xs text-slate-500 leading-relaxed">
                                                    {hasVoiceConfig ? "全真模拟，锻炼临场反应" : "需先配置语音大模型"}
                                                </p>
                                            </div>
                                            {selectedMode === "voice" && (
                                                <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-fuchsia-500 flex items-center justify-center shadow-sm">
                                                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Navigation Buttons */}
                    <div className="flex items-center gap-4 pt-6 border-t border-slate-100">
                        {currentStep > 1 && (
                            <Button
                                variant="outline"
                                onClick={prevStep}
                                className="flex-1 sm:flex-none sm:w-32 h-12 rounded-xl font-medium border-slate-200 text-slate-600 hover:bg-slate-50"
                            >
                                <ChevronLeft className="w-4 h-4 mr-1" /> 返回
                            </Button>
                        )}
                        
                        {currentStep < totalSteps ? (
                            <Button
                                onClick={nextStep}
                                disabled={!canProceed()}
                                className="flex-1 h-12 rounded-xl font-medium bg-slate-900 hover:bg-slate-800 text-white shadow-md transition-all"
                            >
                                下一步 <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        ) : (
                            <div className="flex-1 flex flex-col gap-3">
                                {!hasApiConfig && (
                                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <AlertCircle className="w-4 h-4 text-amber-600" />
                                            <p className="text-xs font-medium text-amber-900">需配置 API 才能开始面试</p>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={onConfigureApi}
                                            className="h-8 border-amber-300 text-amber-700 hover:bg-amber-100 text-xs px-3"
                                        >
                                            去配置
                                        </Button>
                                    </div>
                                )}
                                <Button
                                    className={cn(
                                        "w-full h-14 text-base font-semibold rounded-xl shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5",
                                        selectedMode === "voice"
                                            ? "bg-fuchsia-600 hover:bg-fuchsia-700 shadow-fuchsia-200"
                                            : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                                    )}
                                    onClick={handleStartInterview}
                                    disabled={!resume || !jobDescription.trim() || isLoading || !hasApiConfig}
                                >
                                    {isLoading ? (
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    ) : selectedMode === "voice" ? (
                                        <Headphones className="mr-2 h-5 w-5" />
                                    ) : (
                                        <BrainCircuit className="mr-2 h-5 w-5" />
                                    )}
                                    {selectedMode === "voice" ? "开始语音模拟面试" : "开始文字模拟面试"}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 职位描述弹窗 */}
            <Dialog open={isJobDialogOpen} onOpenChange={setIsJobDialogOpen}>
                <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden rounded-2xl">
                    <div className="bg-slate-50/50 p-6 border-b border-slate-100">
                        <DialogHeader>
                            <DialogTitle className="text-xl flex items-center gap-2">
                                <Briefcase className="w-5 h-5 text-indigo-600" />
                                编辑目标岗位要求
                            </DialogTitle>
                            <DialogDescription className="mt-2 text-sm">
                                请提供尽可能详细的岗位要求（JD），这能帮助AI面试官精准定位考察方向。
                            </DialogDescription>
                        </DialogHeader>
                    </div>
                    <div className="p-6">
                        <Textarea
                            value={tempJobDescription}
                            onChange={(e) => setTempJobDescription(e.target.value)}
                            placeholder="推荐格式：
【岗位名称】高级前端工程师
【工作经验】3-5年
【技术要求】
1. 深入理解 React/Vue 等主流框架原理
2. 熟练掌握 TypeScript，有复杂业务架构经验
3. 熟悉前端工程化、性能优化手段
4. 具备 Node.js 开发经验者优先..."
                            className="h-[280px] resize-none border-slate-200 focus:border-indigo-500 focus:ring-indigo-50 rounded-xl text-sm leading-relaxed p-4"
                        />
                    </div>
                    <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsJobDialogOpen(false)} className="rounded-xl border-slate-200 hover:bg-slate-100">取消</Button>
                        <Button onClick={handleSaveJobDescription} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm px-6">保存内容</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

