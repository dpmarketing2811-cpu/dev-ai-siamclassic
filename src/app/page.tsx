'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  CheckSquare, 
  BrainCircuit, 
  ShieldAlert, 
  BarChart3, 
  History, 
  Database, 
  Settings, 
  LogOut, 
  Upload, 
  ChevronRight, 
  FileUp, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Play, 
  RefreshCw, 
  Layers, 
  ShieldCheck, 
  HelpCircle, 
  Eye, 
  Download, 
  Info, 
  Menu, 
  Bell, 
  User, 
  Clock, 
  ArrowRight,
  TrendingUp,
  AlertOctagon,
  Check
} from 'lucide-react';

// Dynamic import for Recharts to prevent hydration issues
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

export default function App() {
  // Mounting check for SSR safety
  const [mounted, setMounted] = useState(false);

  // Authentication State
  const [user, setUser] = useState<{
    id: string;
    email: string;
    name: string;
    roleId: string;
    roleName: string;
  } | null>(null);
  
  const [loginEmail, setLoginEmail] = useState('accounting@siamclassic.local');
  const [authLoading, setAuthLoading] = useState(true);
  const [loginError, setLoginError] = useState('');

  // Workflow State
  const [activeTab, setActiveTab] = useState(3); // Default to STEP 4: "ประยุกต์ AI งานบัญชี" as primary
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [pipelineSteps, setPipelineSteps] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [devDashboardData, setDevDashboardData] = useState<any>(null);
  
  const [loading, setLoading] = useState(false);
  
  // Submission Form State
  const [docDate, setDocDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [uploadingProgress, setUploadingProgress] = useState<Record<string, number>>({});
  
  // Pipeline Drawer State
  const [activeStepDrawer, setActiveStepDrawer] = useState<any | null>(null);
  const [drawerTab, setDrawerTab] = useState('overview');
  
  // Explanation Modal/Panel State
  const [activeReviewIssue, setActiveReviewIssue] = useState<any | null>(null);
  const [explanationReason, setExplanationReason] = useState('BANK_CLOSED');
  const [explanationText, setExplanationText] = useState('');
  const [managerComments, setManagerComments] = useState('');
  const [adjustedRiskScore, setAdjustedRiskScore] = useState(25);
  const [ceoComments, setCeoComments] = useState('');

  // Sidebar responsive mobile state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  // OpenAI API Key Configuration State
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSavingKey, setIsSavingKey] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);

  useEffect(() => {
    setMounted(true);
    checkSession();
  }, []);

  // Reload data when activeTab changes or user changes
  useEffect(() => {
    if (user) {
      fetchSubmissions();
      fetchIssues();
      fetchPipelineSteps();
      fetchAuditLogs();
      fetchDashboard();
      fetchDevDashboard();
      if (user.roleId === 'developer') {
        fetchSettings();
      }
    }
  }, [user, activeTab]);

  const checkSession = async () => {
    try {
      setAuthLoading(true);
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setUser(data.user);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoginError('');
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail })
      });

      if (!res.ok) {
        const err = await res.json();
        setLoginError(err.error || 'Login failed');
        return;
      }

      const data = await res.json();
      setUser(data.user);
      setActiveTab(3); // Start on AI Application page as requested
    } catch (err) {
      setLoginError('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/me', { method: 'DELETE' });
      setUser(null);
      setUploadedFiles([]);
      setNotes('');
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const res = await fetch('/api/submissions');
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchIssues = async () => {
    try {
      const res = await fetch('/api/issues');
      if (res.ok) {
        const data = await res.json();
        setIssues(data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchPipelineSteps = async () => {
    try {
      const res = await fetch('/api/pipeline/steps');
      if (res.ok) {
        const data = await res.json();
        setPipelineSteps(data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/audit-trail');
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/dashboards?type=ceo');
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchDevDashboard = async () => {
    try {
      const res = await fetch('/api/dashboards?type=developer');
      if (res.ok) {
        const data = await res.json();
        setDevDashboardData(data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setOpenaiApiKey(data.openaiApiKey || '');
      }
    } catch (e) { console.error(e); }
  };

  const handleSaveApiKey = async () => {
    try {
      setIsSavingKey(true);
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openaiApiKey })
      });
      if (res.ok) {
        const data = await res.json();
        alert(data.message || 'บันทึกสำเร็จ');
        fetchSettings();
      } else {
        const err = await res.json();
        alert(err.error || 'เกิดข้อผิดพลาดในการบันทึก');
      }
    } catch (e) {
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleTestApiKey = async () => {
    try {
      setIsTestingKey(true);
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openaiApiKey })
      });
      if (res.ok) {
        const data = await res.json();
        alert(data.message);
      } else {
        const err = await res.json();
        alert(err.message || 'การทดสอบคีย์ล้มเหลว');
      }
    } catch (e) {
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์เพื่อทดสอบ');
    } finally {
      setIsTestingKey(false);
    }
  };

  // Seeding trigger
  const handleTriggerSeed = async () => {
    if (!confirm('คุณต้องการรีเซ็ตและนำเข้าข้อมูลตัวอย่าง 30 วันใหม่หรือไม่?')) return;
    setLoading(true);
    try {
      const res = await fetch('/api/pipeline/steps', { // Mocking custom action
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed' })
      });
      alert('นำเข้าข้อมูลตัวอย่างสำเร็จ!');
      fetchSubmissions();
      fetchIssues();
      fetchAuditLogs();
      fetchDashboard();
      fetchDevDashboard();
    } catch (e) {
      alert('ล้มเหลวในการโหลดข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  // File Upload Logic
  const triggerFileUpload = async (categoryCode: string, file: File) => {
    setUploadingProgress(prev => ({ ...prev, [categoryCode]: 10 }));
    
    // Simulate upload ticks
    const interval = setInterval(() => {
      setUploadingProgress(prev => {
        const curr = prev[categoryCode] || 0;
        if (curr >= 90) {
          clearInterval(interval);
          return prev;
        }
        return { ...prev, [categoryCode]: curr + 20 };
      });
    }, 150);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', categoryCode);
      formData.append('date', docDate);

      const res = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData
      });

      clearInterval(interval);

      if (!res.ok) {
        alert('อัปโหลดไฟล์ล้มเหลว');
        setUploadingProgress(prev => ({ ...prev, [categoryCode]: 0 }));
        return;
      }

      const data = await res.json();
      setUploadingProgress(prev => ({ ...prev, [categoryCode]: 100 }));
      
      setUploadedFiles(prev => {
        return [...prev, {
          id: `file_${Date.now()}_${Math.random()}`,
          categoryCode,
          fileName: data.fileName,
          fileSize: data.fileSize,
          fileType: data.fileType,
          fileHash: data.fileHash,
          filePath: data.filePath
        }];
      });
    } catch (err) {
      clearInterval(interval);
      alert('อัปโหลดเกิดข้อผิดพลาด');
      setUploadingProgress(prev => ({ ...prev, [categoryCode]: 0 }));
    }
  };

  const handleFileDrop = (categoryCode: string, e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      Array.from(e.dataTransfer.files).forEach(f => {
        triggerFileUpload(categoryCode, f);
      });
    }
  };

  const handlePaste = async (categoryCode: string, e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const pastedFile = new File([file], `pasted_image_${Date.now()}.png`, { type: 'image/png' });
          triggerFileUpload(categoryCode, pastedFile);
        }
      }
    }
  };

  // Submit Daily Files Form
  const handleSubmissionSubmit = async (pilotMode = false) => {
    if (uploadedFiles.length === 0) {
      alert('กรุณาแนบไฟล์อย่างน้อย 1 รายการก่อนส่งตรวจ');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentDate: docDate,
          branchCode: 'SCM_HQ',
          companyCode: 'SCM',
          senderName: user?.name || 'ฝ่ายบัญชี',
          notes,
          files: uploadedFiles
        })
      });

      if (!res.ok) {
        alert('บันทึกชุดงานล้มเหลว');
        return;
      }

      const data = await res.json();
      
      // Auto run pipeline if fully uploaded or in pilot mode
      const pipelineRes = await fetch('/api/pipeline/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: data.submissionId,
          userEmail: user?.email,
          userName: user?.name,
          userRole: user?.roleId
        })
      });

      const pipelineData = await pipelineRes.json();
      alert(`ส่งเอกสารสำเร็จ! ระบบ AI และ Rule Engine ตรวจพบข้อสังเกตความเสี่ยงจำนวน ${pipelineData.issueCount} รายการ สถานะใหม่: ${pipelineData.finalStatus}`);
      
      // Reset Upload form
      setUploadedFiles([]);
      setNotes('');
      setActiveTab(0); // Move to Overview list
    } catch (e) {
      alert('ระบบประมวลผลข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  // Run pipeline for specific submission from UI list
  const runPipelineForSubmission = async (subId: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/pipeline/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: subId,
          userEmail: user?.email,
          userName: user?.name,
          userRole: user?.roleId
        })
      });
      const data = await res.json();
      alert(`ประมวลผลระบบเสร็จสิ้น! พบความเสี่ยง ${data.issueCount} ประเด็น สถานะปัจจุบัน: ${data.finalStatus}`);
      fetchSubmissions();
      fetchIssues();
      fetchAuditLogs();
    } catch (e) {
      alert('ประมวลผลล้มเหลว');
    } finally {
      setLoading(false);
    }
  };

  // Accounting submit explanation
  const handleSubmitExplanation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!explanationText) return alert('กรุณาระบุรายละเอียดคำชี้แจง');
    setLoading(true);
    try {
      const res = await fetch('/api/explanations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueId: activeReviewIssue.id,
          reason: explanationReason,
          explanationText,
          userName: user?.name,
          userEmail: user?.email
        })
      });

      if (res.ok) {
        alert('บันทึกคำชี้แจงและส่งต่อหัวหน้าฝ่ายบัญชีสำเร็จ');
        setActiveReviewIssue(null);
        setExplanationText('');
        fetchIssues();
        fetchSubmissions();
      } else {
        alert('ล้มเหลวในการส่งข้อมูล');
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Manager Approve/Reject
  const handleManagerReviewSubmit = async (action: 'APPROVE' | 'REJECT') => {
    setLoading(true);
    try {
      const res = await fetch('/api/manager-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: activeReviewIssue.submissionId,
          issueId: activeReviewIssue.id,
          action,
          comments: managerComments,
          adjustedRiskScore,
          userName: user?.name,
          userEmail: user?.email
        })
      });

      if (res.ok) {
        alert(action === 'APPROVE' ? 'อนุมัติคำชี้แจงและส่งต่อให้ CEO เรียบร้อย' : 'ส่งกลับให้ฝ่ายบัญชีทำการชี้แจงใหม่สำเร็จ');
        setActiveReviewIssue(null);
        setManagerComments('');
        fetchIssues();
        fetchSubmissions();
      } else {
        alert('เกิดข้อผิดพลาดในการเซฟข้อมูล');
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // CEO Decision Submit
  const handleCeoDecisionSubmit = async (action: 'APPROVE' | 'REJECT' | 'ACKNOWLEDGE') => {
    setLoading(true);
    try {
      const res = await fetch('/api/ceo-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: activeReviewIssue.submissionId,
          issueId: activeReviewIssue.id,
          action,
          comments: ceoComments,
          userName: user?.name,
          userEmail: user?.email
        })
      });

      if (res.ok) {
        alert(`ดำเนินการอนุมัติ (${action}) และบันทึกประวัติการตัดสินใจลงทะเบียนเรียบร้อย`);
        setActiveReviewIssue(null);
        setCeoComments('');
        fetchIssues();
        fetchSubmissions();
      } else {
        alert('เกิดข้อผิดพลาด');
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Feature Flag Toggle inside Developer Panel
  const handleToggleFlag = async (stepCode: string, currentEnabled: boolean) => {
    try {
      const res = await fetch('/api/pipeline/steps', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepCode,
          isEnabled: !currentEnabled,
          userEmail: user?.email,
          userName: user?.name,
          userRole: user?.roleId
        })
      });
      if (res.ok) {
        fetchPipelineSteps();
        fetchDevDashboard();
      }
    } catch (e) { console.error(e); }
  };

  const handleStepStatusChange = async (stepCode: string, newStatus: string) => {
    try {
      const res = await fetch('/api/pipeline/steps', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepCode,
          status: newStatus,
          userEmail: user?.email,
          userName: user?.name,
          userRole: user?.roleId
        })
      });
      if (res.ok) {
        fetchPipelineSteps();
        if (activeStepDrawer && activeStepDrawer.stepCode === stepCode) {
          const updated = await res.json();
          setActiveStepDrawer(updated);
        }
      }
    } catch (e) { console.error(e); }
  };

  if (!mounted) return null;

  // Render Auth screen if not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-dark-brown via-medium-brown to-primary-brick flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="flex justify-center text-6xl">🧱</div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-cream leading-tight">
            DEV AI FOR SIAMCLASSIC
          </h2>
          <p className="mt-2 text-center text-sm text-warm-gray max-w-sm mx-auto">
            ระบบพัฒนา AI สำหรับรวบรวม ตรวจสอบ และติดตามงานบัญชีประจำวัน
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-light-cream py-8 px-4 shadow-premium-lg rounded-2xl sm:px-10 border border-border-brick">
            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label className="block text-sm font-medium text-text-dark">
                  เลือกผู้ใช้งานจำลอง (Mock Account)
                </label>
                <div className="mt-1">
                  <select
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="block w-full px-3 py-3 border border-border-brick rounded-lg shadow-sm focus:outline-none focus:ring-primary-brick focus:border-primary-brick bg-white text-text-dark font-medium"
                  >
                    <option value="accounting@siamclassic.local">ฝ่ายบัญชี (accounting@siamclassic.local)</option>
                    <option value="manager@siamclassic.local">หัวหน้าฝ่ายบัญชี (manager@siamclassic.local)</option>
                    <option value="ceo@siamclassic.local">CEO (ceo@siamclassic.local)</option>
                    <option value="developer@siamclassic.local">Developer / Admin (developer@siamclassic.local)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-dark">
                  รหัสผ่าน
                </label>
                <div className="mt-1">
                  <input
                    type="password"
                    disabled
                    value="••••••••••••"
                    className="block w-full px-3 py-3 border border-border-brick rounded-lg bg-warm-gray bg-opacity-20 text-gray-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 text-primary-brick focus:ring-primary-brick border-border-brick rounded"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-text-dark font-medium">
                    จดจำฉันในเครื่องนี้ (Remember me)
                  </label>
                </div>
              </div>

              {loginError && (
                <div className="text-danger-brick text-sm font-bold bg-red-50 p-3 rounded-lg flex items-center gap-2">
                  <AlertTriangle size={16} /> {loginError}
                </div>
              )}

              <div>
                <button
                  type="submit"
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-base font-medium text-white bg-primary-brick hover:bg-secondary-terracotta focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-brick transition-all duration-200"
                >
                  เข้าสู่ระบบ
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Sidebar Menu list according to permissions
  const menuItems = [
    { title: 'ภาพรวม', icon: LayoutDashboard, roles: ['accounting', 'accounting_manager', 'ceo', 'developer'] },
    { title: 'ส่งไฟล์ประจำวัน', icon: Upload, roles: ['accounting', 'developer'] },
    { title: 'งานรอตรวจ', icon: CheckSquare, roles: ['accounting', 'accounting_manager', 'ceo', 'developer'] },
    { title: 'ประยุกต์ AI งานบัญชี', icon: BrainCircuit, roles: ['accounting_manager', 'ceo', 'developer'] }, // Primary Tab
    { title: 'ผลการตรวจสอบ', icon: ShieldAlert, roles: ['accounting', 'accounting_manager', 'ceo', 'developer'] },
    { title: 'Dashboard สำหรับ CEO', icon: BarChart3, roles: ['ceo', 'developer'] },
    { title: 'ประวัติการทำงาน', icon: History, roles: ['accounting_manager', 'ceo', 'developer'] },
    { title: 'จัดการข้อมูลตัวอย่าง', icon: Database, roles: ['developer'] },
    { title: 'ตั้งค่าระบบ', icon: Settings, roles: ['developer'] }
  ];

  // Map state to colors for status lights
  const statusColors: Record<string, { bg: string, text: string, name: string }> = {
    draft: { bg: 'bg-gray-100', text: 'text-gray-600', name: 'ร่างเอกสาร' },
    submitted: { bg: 'bg-blue-50', text: 'text-blue-700', name: 'ส่งตรวจสอบแล้ว' },
    auditing: { bg: 'bg-purple-50', text: 'text-purple-700', name: 'กำลังตรวจสอบ' },
    review_accounting: { bg: 'bg-amber-50', text: 'text-amber-700', name: 'รอฝ่ายบัญชีชี้แจง' },
    review_manager: { bg: 'bg-orange-50', text: 'text-orange-700', name: 'รอหัวหน้าบัญชีอนุมัติ' },
    review_ceo: { bg: 'bg-red-50', text: 'text-red-700', name: 'รอ CEO ตัดสินใจ' },
    completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', name: 'ปิดงานสมบูรณ์' },
    rejected: { bg: 'bg-rose-50', text: 'text-rose-700', name: 'ส่งกลับแก้ไข' }
  };

  const severityColors: Record<string, string> = {
    low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    medium: 'bg-amber-50 text-amber-800 border-amber-200',
    high: 'bg-orange-50 text-orange-800 border-orange-200',
    critical: 'bg-rose-50 text-rose-800 border-rose-200'
  };

  const statusText: Record<string, string> = {
    not_started: 'ยังไม่เริ่ม',
    planning: 'กำลังวางแผน',
    developing: 'กำลังพัฒนา',
    testing: 'กำลังทดสอบ',
    pilot: 'ทดลองใช้งาน',
    active: 'เปิดใช้งาน',
    paused: 'พักการใช้งาน',
    completed: 'พัฒนาเสร็จสิ้น',
    error: 'พบข้อผิดพลาด'
  };

  const stepStatusColors: Record<string, string> = {
    not_started: 'bg-gray-200 text-gray-700 border-gray-300',
    planning: 'bg-sky-50 text-sky-700 border-sky-200',
    developing: 'bg-blue-100 text-blue-800 border-blue-200',
    testing: 'bg-purple-50 text-purple-700 border-purple-200',
    pilot: 'bg-orange-100 text-orange-800 border-orange-200',
    active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    paused: 'bg-amber-100 text-amber-800 border-amber-200',
    completed: 'bg-teal-100 text-teal-800 border-teal-200',
    error: 'bg-red-100 text-red-800 border-red-200'
  };

  return (
    <div className="flex h-screen bg-light-cream overflow-hidden font-sans">
      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-dark-brown bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Layout */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 bg-dark-brown text-cream flex flex-col justify-between transform transition-transform duration-300 lg:translate-x-0 lg:static lg:inset-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          {/* Logo & Header */}
          <div className="p-6 border-b border-medium-brown flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🧱</span>
              <div>
                <h1 className="font-extrabold text-sm leading-tight text-white uppercase tracking-wider">DEV AI</h1>
                <p className="text-xs text-warm-gray">SIAMCLASSIC</p>
              </div>
            </div>
            <button className="lg:hidden text-cream" onClick={() => setSidebarOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-200px)]">
            {menuItems.map((item, idx) => {
              const isAllowed = item.roles.includes(user.roleId);
              if (!isAllowed) return null;

              const Icon = item.icon;
              const isActive = activeTab === idx;

              return (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveTab(idx);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-150 ${
                    isActive 
                      ? 'bg-primary-brick text-white shadow-premium' 
                      : 'text-warm-gray hover:bg-medium-brown hover:text-white'
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.title}</span>
                  {item.title === 'ประยุกต์ AI งานบัญชี' && (
                    <span className="ml-auto bg-secondary-terracotta text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                      หลัก
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card footer */}
        <div className="p-4 border-t border-medium-brown">
          <div className="flex items-center gap-3 p-2 bg-medium-brown bg-opacity-30 rounded-xl">
            <div className="h-10 w-10 bg-secondary-terracotta rounded-lg flex items-center justify-center text-white font-bold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <p className="text-xs text-warm-gray truncate">{user.roleName}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full mt-3 flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-warm-gray hover:text-white border border-medium-brown hover:border-primary-brick rounded-lg transition-colors"
          >
            <LogOut size={14} />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Main Navbar Header */}
        <header className="bg-white border-b border-border-brick px-6 py-4 flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-4">
            <button className="lg:hidden text-text-dark" onClick={() => setSidebarOpen(true)}>
              <Menu size={24} />
            </button>
            <div>
              <h2 className="text-xl font-bold text-text-dark">
                {menuItems[activeTab]?.title}
              </h2>
              <p className="text-xs text-gray-500 hidden sm:block">
                ระบบพัฒนา AI สำหรับรวบรวม ตรวจสอบ และติดตามงานบัญชีประจำวัน
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* System Status Light */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
              <span>ระบบออนไลน์ (PostgreSQL)</span>
            </div>

            {/* Date text */}
            <div className="text-sm text-gray-500 hidden lg:block font-medium">
              📅 {new Date().toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>

            {/* Notifications Bell */}
            <div className="relative">
              <button 
                onClick={() => setNotificationOpen(!notificationOpen)}
                className="p-2 text-gray-500 hover:text-text-dark bg-light-cream hover:bg-cream rounded-full transition-colors relative"
              >
                <Bell size={18} />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-primary-brick rounded-full" />
              </button>

              {notificationOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-white border border-border-brick rounded-xl shadow-premium-lg z-50 p-4">
                  <h3 className="font-bold text-sm text-text-dark mb-3 border-b pb-2 flex justify-between">
                    <span>การแจ้งเตือนวันนี้</span>
                    <button className="text-xs text-primary-brick" onClick={() => setNotificationOpen(false)}>ปิด</button>
                  </h3>
                  <div className="space-y-3 max-h-60 overflow-y-auto text-xs">
                    <div className="p-2 bg-light-cream rounded-lg">
                      <p className="font-bold text-text-dark">ตรวจพบส่วนต่างยอดเงินสด</p>
                      <p className="text-gray-500">ยอดฝากจริงขาดไป 5,000.00 บาท ของวันที่ 2026-07-08</p>
                      <span className="text-[10px] text-gray-400 block mt-1">10 นาทีที่แล้ว</span>
                    </div>
                    <div className="p-2 bg-light-cream rounded-lg">
                      <p className="font-bold text-text-dark">บจก.ไทยสากล วงเงินเครดิตเกิน</p>
                      <p className="text-gray-500">มียอดสั่งซื้อสะสมเกินวงเงิน 50,000.00 บาท</p>
                      <span className="text-[10px] text-gray-400 block mt-1">2 ชั่วโมงที่แล้ว</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Developer seed shortcuts */}
            {user.roleId === 'developer' && (
              <button 
                onClick={handleTriggerSeed}
                className="hidden sm:flex items-center gap-1.5 bg-secondary-terracotta text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-primary-brick transition-colors shadow-sm"
              >
                <RefreshCw size={12} />
                <span>รีเซ็ตเดโมข้อมูล</span>
              </button>
            )}
          </div>
        </header>

        {/* Tab Contents View */}
        <main className="flex-1 overflow-y-auto p-6 bg-light-cream bg-opacity-30">

          {/* TAB 0: ภาพรวม (Overview) */}
          {activeTab === 0 && (
            <div className="space-y-6">
              {/* Welcome banner */}
              <div className="bg-gradient-to-r from-primary-brick to-secondary-terracotta text-white p-6 rounded-2xl shadow-premium relative overflow-hidden">
                <div className="relative z-10 max-w-lg">
                  <h3 className="text-2xl font-black">ยินดีต้อนรับสู่ DEV AI FOR SIAMCLASSIC</h3>
                  <p className="mt-2 text-sm text-cream text-opacity-90">
                    ระบบวิเคราะห์และคัดกรองงานบัญชีแบบอัตโนมัติ ช่วยให้ฝ่ายบัญชีชี้แจงความผิดปกติ หัวหน้าบัญชีอนุมัติสะดวกรวดเร็ว และ CEO ตัดสินใจเฉพาะส่วนที่มีความเสี่ยงสูง
                  </p>
                </div>
                <div className="absolute right-6 bottom-0 text-8xl opacity-15 select-none hidden md:block">🧱</div>
              </div>

              {/* Status Header */}
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-bold text-lg text-text-dark">ชุดงานบัญชีนำส่งย้อนหลัง</h4>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">จำนวนทั้งหมด: {submissions.length} วันทำการ</span>
                </div>
              </div>

              {/* Submissions list grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {submissions.map((sub, idx) => {
                  const stat = statusColors[sub.status] || { bg: 'bg-gray-100', text: 'text-gray-700', name: sub.status };
                  const subDate = new Date(sub.documentDate).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });

                  return (
                    <div key={sub.id} className="bg-white rounded-2xl border border-border-brick shadow-premium p-5 flex flex-col justify-between hover:shadow-premium-lg transition-shadow">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-gray-400 block font-bold">SCM / HQ</span>
                            <span className="font-bold text-text-dark text-base">{subDate}</span>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${stat.bg} ${stat.text}`}>
                            {stat.name}
                          </span>
                        </div>

                        <div className="mt-4 space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">ผู้ส่งข้อมูล:</span>
                            <span className="font-medium text-text-dark">{sub.senderName}</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">แนบไฟล์แล้ว:</span>
                            <span className="font-medium text-text-dark font-mono">{sub.files?.length || 0} / 4 หมวด</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">ความครบถ้วน:</span>
                            <span className="font-bold text-primary-brick">{sub.completeness}%</span>
                          </div>
                          {sub.notes && (
                            <div className="bg-light-cream bg-opacity-40 p-2 rounded-lg text-xs mt-2 text-gray-600 border border-dashed">
                              📝 <span className="italic">{sub.notes}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t flex gap-2">
                        {sub.status === 'review_accounting' && user.roleId === 'accounting' && (
                          <button
                            onClick={() => setActiveTab(2)} // Go to wait audit
                            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-lg text-center transition-colors"
                          >
                            ชี้แจงความผิดปกติ
                          </button>
                        )}
                        {sub.status === 'review_manager' && user.roleId === 'accounting_manager' && (
                          <button
                            onClick={() => setActiveTab(2)}
                            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2 rounded-lg text-center transition-colors"
                          >
                            ตรวจคำชี้แจง
                          </button>
                        )}
                        {sub.status === 'review_ceo' && user.roleId === 'ceo' && (
                          <button
                            onClick={() => setActiveTab(2)}
                            className="flex-1 bg-primary-brick hover:bg-secondary-terracotta text-white text-xs font-bold py-2 rounded-lg text-center transition-colors"
                          >
                            CEO อนุมัติความเสี่ยง
                          </button>
                        )}
                        {user.roleId === 'developer' && (
                          <button
                            onClick={() => runPipelineForSubmission(sub.id)}
                            className="flex-1 bg-medium-brown hover:bg-primary-brick text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1 transition-colors"
                          >
                            <Play size={12} />
                            <span>รัน Pipeline AI</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 1: ส่งไฟล์ประจำวัน (Daily Submission) */}
          {activeTab === 1 && (
            <div className="max-w-4xl mx-auto bg-white border border-border-brick rounded-2xl shadow-premium p-6">
              <div className="border-b pb-4 mb-6">
                <h3 className="text-xl font-bold text-text-dark">ส่งไฟล์ตรวจสอบประจำวัน</h3>
                <p className="text-xs text-gray-500 mt-1">อัปโหลดไฟล์นำส่งบัญชีเพื่อตรวจสอบโดยระบบ AI อัตโนมัติ</p>
              </div>

              {/* Form Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase">วันที่นำส่งเอกสาร</label>
                  <input
                    type="date"
                    value={docDate}
                    onChange={(e) => setDocDate(e.target.value)}
                    className="mt-1 block w-full border border-border-brick rounded-lg px-3 py-2 bg-white text-text-dark font-medium focus:ring-primary-brick focus:border-primary-brick focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase">สาขา / บริษัท</label>
                  <input
                    type="text"
                    disabled
                    value="สำนักงานใหญ่ (SCM_HQ) / บจก. สยามคลาสสิค"
                    className="mt-1 block w-full border border-border-brick rounded-lg px-3 py-2 bg-gray-50 text-gray-400 font-medium"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase">หมายเหตุเพิ่มเติม</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ใส่คำชี้แจงเบื้องต้นหรือโน้ตสรุปประจำวัน..."
                    className="mt-1 block w-full border border-border-brick rounded-lg px-3 py-2 focus:ring-primary-brick focus:border-primary-brick focus:outline-none text-text-dark text-sm"
                  />
                </div>
              </div>

              {/* 4 File Categories Upload Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {[
                  { code: 'PAYIN', name: 'หมวดที่ 1: ใบเพย์อิน + โน้ต', desc: 'สลิปใบเสร็จนำฝากและโน้ตชี้แจง (JPG, PDF, PNG)', accept: '.pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv' },
                  { code: 'SALES', name: 'หมวดที่ 2: รายงานขายสิ้นวัน', desc: 'ตารางรายงานสรุปยอดขาย (XLSX, CSV, PDF, รูปภาพ)', accept: '.pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv' },
                  { code: 'RECEIVABLE', name: 'หมวดที่ 3: รายงานรับชำระหนี้', desc: 'รายงานเก็บเงินลูกหนี้ประจำวัน (XLSX, CSV, PDF, รูปภาพ)', accept: '.pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv' },
                  { code: 'CREDIT', name: 'หมวดที่ 4: รายงานเครดิต', desc: 'รายงานการเปิดบัญชีเชื่อและวงเงินเครดิต (XLSX, CSV, PDF, รูปภาพ)', accept: '.pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv' }
                ].map((cat) => {
                  const catFiles = uploadedFiles.filter(f => f.categoryCode === cat.code);
                  const progress = uploadingProgress[cat.code] || 0;

                  return (
                    <div 
                      key={cat.code}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleFileDrop(cat.code, e)}
                      onPaste={(e) => handlePaste(cat.code, e)}
                      tabIndex={0}
                      className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center transition-all focus:ring-2 focus:ring-primary-brick focus:outline-none ${
                        catFiles.length > 0
                          ? 'border-emerald-300 bg-emerald-50 bg-opacity-10' 
                          : 'border-border-brick hover:border-primary-brick hover:bg-warm-gray hover:bg-opacity-10'
                      }`}
                    >
                      <FileUp className={catFiles.length > 0 ? 'text-emerald-500' : 'text-gray-400'} size={32} />
                      <span className="font-bold text-sm text-text-dark mt-2">{cat.name}</span>
                      <span className="text-[10px] text-gray-500 text-center mt-1 max-w-[200px]">{cat.desc}</span>
                      <span className="text-[9px] text-gray-400 mt-1 text-center">💡 ลากวาง หรือคลิกที่นี่แล้วกด Ctrl+V เพื่อวางภาพ</span>

                      <div className="mt-4 flex flex-col items-center">
                        <label className="bg-white border border-border-brick hover:border-primary-brick text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm cursor-pointer hover:bg-light-cream transition-colors text-text-dark">
                          เลือกไฟล์
                          <input
                            type="file"
                            multiple
                            accept={cat.accept}
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files) {
                                Array.from(e.target.files).forEach(f => {
                                  triggerFileUpload(cat.code, f);
                                });
                              }
                            }}
                          />
                        </label>
                        {progress > 0 && progress < 100 && (
                          <div className="w-32 bg-gray-200 rounded-full h-1.5 mt-3">
                            <div className="bg-primary-brick h-1.5 rounded-full" style={{ width: `${progress}%` }} />
                          </div>
                        )}
                      </div>

                      {/* Render uploaded files list */}
                      {catFiles.length > 0 && (
                        <div className="mt-4 w-full space-y-1.5 border-t pt-3">
                          {catFiles.map((file: any, fIdx: number) => (
                            <div key={file.id || fIdx} className="bg-white p-2 rounded-lg border flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 truncate pr-2">
                                <CheckCircle2 className="text-emerald-500 shrink-0" size={14} />
                                <span className="font-mono text-emerald-800 truncate font-medium">{file.fileName}</span>
                              </div>
                              <button 
                                onClick={() => setUploadedFiles(prev => prev.filter(f => f.id !== file.id && f.fileName !== file.fileName))}
                                className="text-red-500 hover:text-red-700 font-bold px-1"
                              >
                                ลบ
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Progress Bar & Buttons */}
              <div className="bg-light-cream bg-opacity-50 p-4 rounded-xl border border-dashed flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-primary-brick bg-opacity-15 text-primary-brick rounded-full flex items-center justify-center font-bold">
                    {Math.round((uploadedFiles.length / 4) * 100)}%
                  </div>
                  <div>
                    <h5 className="font-bold text-sm text-text-dark">ความครบถ้วนของเอกสารประจำวัน</h5>
                    <p className="text-xs text-gray-500">แนบไฟล์แล้ว {uploadedFiles.length} จาก 4 หมวดหมู่หลัก</p>
                  </div>
                </div>

                <div className="flex gap-2 w-full md:w-auto">
                  <button 
                    disabled={loading}
                    onClick={() => handleSubmissionSubmit(false)}
                    className="flex-1 md:flex-none bg-primary-brick hover:bg-secondary-terracotta text-white font-bold px-5 py-2.5 rounded-xl shadow transition-colors text-sm"
                  >
                    {loading ? 'กำลังส่งงาน...' : 'ส่งชุดงานให้ระบบตรวจสอบ'}
                  </button>
                  <button 
                    disabled={loading}
                    onClick={() => handleSubmissionSubmit(true)}
                    className="flex-1 md:flex-none bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 py-2.5 rounded-xl shadow transition-colors text-sm"
                  >
                    ส่งให้ AI ทดลองประมวลผล (Pilot)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: งานรอตรวจ (Pending Review) */}
          {activeTab === 2 && (
            <div className="space-y-6">
              <div className="bg-white border border-border-brick rounded-2xl shadow-premium p-6">
                <h3 className="text-xl font-bold text-text-dark border-b pb-4 mb-4">
                  รายการงานรอสอบทาน ({user.roleName})
                </h3>

                {/* Filters info based on role */}
                <div className="bg-cream bg-opacity-20 text-xs p-3 rounded-lg border border-border-brick mb-4 text-gray-600">
                  💡 {user.roleId === 'accounting' && 'แสดงข้อคลาดเคลื่อนที่คุณจำเป็นต้องอัปโหลดโน้ต/เหตุผลชี้แจงเพื่อส่งต่อหัวหน้าบัญชี'}
                  {user.roleId === 'accounting_manager' && 'แสดงรายการคำชี้แจงความเสี่ยงสูงจากฝ่ายบัญชีเพื่อพิจารณา ปรับเปลี่ยนระดับความเสี่ยง หรือส่งกลับแก้ไข'}
                  {user.roleId === 'ceo' && 'แสดงเฉพาะยอดการฝากเงินสดล่าช้า ยอดขาดส่ง หรือลูกค้าซื้อเชื่อเกินวงเงินสะสมค้างชำระที่มีความเสี่ยงระดับสูง'}
                  {user.roleId === 'developer' && 'สิทธิ์ผู้ดูแลระบบ: สามารถมองเห็นและสลับรีวิวข้อมูลได้ทุกบทบาทสำหรับการทดสอบ'}
                </div>

                {/* Filter and render pending lists */}
                {(() => {
                  const filteredIssues = issues.filter(iss => {
                    if (user.roleId === 'accounting') return iss.status === 'review_accounting';
                    if (user.roleId === 'accounting_manager') return iss.status === 'review_manager';
                    if (user.roleId === 'ceo') return iss.status === 'review_ceo';
                    return true; // Developer sees all
                  });

                  if (filteredIssues.length === 0) {
                    return (
                      <div className="text-center py-12 text-gray-400">
                        <CheckCircle2 size={48} className="mx-auto text-emerald-500 opacity-60 mb-2" />
                        <p className="font-bold">ไม่มีรายการค้างตรวจสอบ</p>
                        <p className="text-xs">รายการบัญชีและเอกสารทั้งหมดตรงกัน 100% เรียบร้อยดี</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      {filteredIssues.map((iss) => {
                        const isSelected = activeReviewIssue?.id === iss.id;

                        return (
                          <div key={iss.id} className={`border rounded-xl p-5 bg-white transition-all shadow-sm ${isSelected ? 'border-primary-brick ring-1 ring-primary-brick' : 'border-border-brick'}`}>
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                              <div>
                                <span className={`border px-2 py-0.5 rounded text-[10px] font-bold uppercase ${severityColors[iss.severity]}`}>
                                  ความเสี่ยง: {iss.severity === 'critical' ? 'วิกฤต' : (iss.severity === 'high' ? 'สูง' : 'ปานกลาง')}
                                </span>
                                <h4 className="font-bold text-text-dark mt-1 text-base">{iss.title}</h4>
                                <p className="text-xs text-gray-500 font-mono mt-0.5">Submission ID: {iss.submissionId.substring(0,8)}... | รหัส: {iss.issueCode}</p>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs bg-gray-100 px-2.5 py-1 rounded text-text-dark font-bold font-mono">
                                  ส่วนต่าง: {iss.differenceValue ? parseFloat(iss.differenceValue).toLocaleString() : '0.00'} บาท
                                </span>
                                <button
                                  onClick={() => setActiveReviewIssue(isSelected ? null : iss)}
                                  className="bg-primary-brick hover:bg-secondary-terracotta text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors"
                                >
                                  {isSelected ? 'ย่อหน้าต่าง' : 'เปิดตรวจสอบรายการ'}
                                </button>
                              </div>
                            </div>

                            <p className="text-sm text-gray-600 mt-3 bg-light-cream bg-opacity-40 p-3 rounded-lg border border-dashed leading-relaxed">
                              {iss.description}
                            </p>

                            {/* Expanded Action Panel */}
                            {isSelected && (
                              <div className="mt-5 pt-5 border-t border-dashed space-y-4">
                                
                                {/* 1. Accounting Action Form */}
                                {iss.status === 'review_accounting' && (
                                  <form onSubmit={handleSubmitExplanation} className="space-y-3">
                                    <h5 className="font-bold text-xs text-text-dark uppercase">การชี้แจงความต่างบัญชี (ฝ่ายบัญชี)</h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div>
                                        <label className="block text-xs font-medium text-gray-500">เหตุผลประกอบการคลาดเคลื่อน</label>
                                        <select
                                          value={explanationReason}
                                          onChange={(e) => setExplanationReason(e.target.value)}
                                          className="mt-1 block w-full border border-border-brick rounded-lg p-2.5 bg-white text-text-dark text-xs focus:outline-none"
                                        >
                                          <option value="BANK_CLOSED">ธนาคารปิดก่อนการนำฝากประจำวัน</option>
                                          <option value="NEXT_DAY_DEPOSIT">ฝากเงินสะสมเข้าธนาคารวันถัดไป</option>
                                          <option value="CUSTOMER_SHORTFALL">ลูกค้าโอนหรือชำระไม่ครบยอดแจ้งหนี้</option>
                                          <option value="MULTIPLE_INVOICES_RECON">รับชำระเงินโอนรวมหลายบิล</option>
                                          <option value="PETTY_CASH_EXPENSE">นำเงินสดหักจ่ายสวัสดิการ/เงินสดย่อยหน้าร้าน</option>
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-xs font-medium text-gray-500">แนบหลักฐานเพิ่มเติม (ถ้ามี)</label>
                                        <input
                                          type="file"
                                          disabled
                                          className="mt-1 block w-full border border-border-brick rounded-lg p-2 bg-gray-50 text-xs text-gray-400"
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <label className="block text-xs font-medium text-gray-500">คำชี้แจงอย่างละเอียด</label>
                                      <textarea
                                        rows={3}
                                        value={explanationText}
                                        onChange={(e) => setExplanationText(e.target.value)}
                                        placeholder="ระบุข้อเท็จจริง เลขที่ใบเสร็จ หรือเหตุผลทางธุรกิจ..."
                                        className="mt-1 block w-full border border-border-brick rounded-lg p-2.5 text-xs text-text-dark focus:outline-none"
                                      />
                                    </div>
                                    <button
                                      type="submit"
                                      disabled={loading}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm"
                                    >
                                      {loading ? 'กำลังส่งบันทึก...' : 'บันทึกชี้แจงและส่งตรวจสอบซ้ำ'}
                                    </button>
                                  </form>
                                )}

                                {/* 2. Manager Action Form */}
                                {iss.status === 'review_manager' && (
                                  <div className="space-y-4 bg-warm-gray bg-opacity-20 p-4 rounded-xl border">
                                    <h5 className="font-bold text-xs text-text-dark uppercase">การตรวจสอบคำชี้แจง (หัวหน้าฝ่ายบัญชี)</h5>
                                    
                                    {/* Display Accounting Explanation details */}
                                    {iss.explanations && iss.explanations.length > 0 && (
                                      <div className="bg-white p-3 rounded-lg border text-xs space-y-1">
                                        <p className="text-gray-500">คำชี้แจงจากฝ่ายบัญชี ({iss.explanations[0].submittedBy}):</p>
                                        <p className="font-bold text-text-dark font-mono bg-amber-50 p-2 rounded border border-amber-200 mt-1">
                                          [{iss.explanations[0].reason}] {iss.explanations[0].explanationText}
                                        </p>
                                      </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div>
                                        <label className="block text-xs font-medium text-gray-500">ปรับแก้ระดับความเสี่ยง (Risk Score 0-100)</label>
                                        <input
                                          type="number"
                                          min="0"
                                          max="100"
                                          value={adjustedRiskScore}
                                          onChange={(e) => setAdjustedRiskScore(parseInt(e.target.value))}
                                          className="mt-1 block w-full border border-border-brick rounded-lg p-2.5 bg-white text-text-dark text-xs focus:outline-none font-bold"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-medium text-gray-500">หมายเหตุของหัวหน้าฝ่ายบัญชี</label>
                                        <input
                                          type="text"
                                          value={managerComments}
                                          onChange={(e) => setManagerComments(e.target.value)}
                                          placeholder="ระบุข้อเสนอแนะ หรือบันทึกเพื่อส่งต่อ..."
                                          className="mt-1 block w-full border border-border-brick rounded-lg p-2.5 bg-white text-text-dark text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => handleManagerReviewSubmit('APPROVE')}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm"
                                      >
                                        อนุมัติและส่งเสนอ CEO
                                      </button>
                                      <button
                                        onClick={() => handleManagerReviewSubmit('REJECT')}
                                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm"
                                      >
                                        ปฏิเสธและส่งกลับฝ่ายบัญชี
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* 3. CEO Action Form */}
                                {iss.status === 'review_ceo' && (
                                  <div className="space-y-4 bg-warm-gray bg-opacity-20 p-4 rounded-xl border">
                                    <h5 className="font-bold text-xs text-text-dark uppercase">การตัดสินใจขั้นสุดท้าย (CEO)</h5>
                                    
                                    {/* Display explanation and manager review comments */}
                                    {iss.explanations && iss.explanations.length > 0 && (
                                      <div className="bg-white p-3 rounded-lg border text-xs space-y-1">
                                        <p className="text-gray-500">คำชี้แจงของฝ่ายบัญชี:</p>
                                        <p className="font-medium text-text-dark bg-amber-50 p-2 rounded border border-amber-200">{iss.explanations[0].explanationText}</p>
                                      </div>
                                    )}
                                    {iss.managerReviews && iss.managerReviews.length > 0 && (
                                      <div className="bg-white p-3 rounded-lg border text-xs space-y-1">
                                        <p className="text-gray-500">ความเห็นของหัวหน้าฝ่ายบัญชี:</p>
                                        <p className="font-medium text-text-dark bg-orange-50 p-2 rounded border border-orange-200">{iss.managerReviews[0].comments}</p>
                                      </div>
                                    )}

                                    <div>
                                      <label className="block text-xs font-medium text-gray-500">คำสั่งการ / บันทึกความเห็น CEO</label>
                                      <input
                                        type="text"
                                        value={ceoComments}
                                        onChange={(e) => setCeoComments(e.target.value)}
                                        placeholder="ระบุคำสั่งการเพื่อปิดยอดใน ACCURA..."
                                        className="mt-1 block w-full border border-border-brick rounded-lg p-2.5 bg-white text-text-dark text-xs focus:outline-none"
                                      />
                                    </div>

                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => handleCeoDecisionSubmit('APPROVE')}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm"
                                      >
                                        อนุมัติรับทราบยอด (ปิดวัน)
                                      </button>
                                      <button
                                        onClick={() => handleCeoDecisionSubmit('REJECT')}
                                        className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm"
                                      >
                                        ส่งกลับทบทวนบัญชี
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* TAB 3: ประยุกต์ AI งานบัญชี (AI Application Pipeline) */}
          {activeTab === 3 && (
            <div className="space-y-6">
              {/* Conveyor Belt Diagram Banner */}
              <div className="bg-white border border-border-brick rounded-2xl p-5 shadow-premium overflow-x-auto">
                <div className="flex items-center gap-2 border-b pb-3 mb-4">
                  <Layers className="text-primary-brick" size={20} />
                  <div>
                    <h3 className="font-extrabold text-base text-text-dark">AI Pipeline Conveyor Belt</h3>
                    <p className="text-[10px] text-gray-500">สายพานจำลองการนำส่งข้อมูลและการทำงานของปัญญาประดิษฐ์ในระบบบัญชี</p>
                  </div>
                </div>

                {/* Horizontal Conveyor belt for Desktop, responsive wrapping on small */}
                <div className="flex gap-3 min-w-max pb-2 pt-1.5 px-1 relative">
                  {/* Decorative Belt design */}
                  <div className="absolute top-10 inset-x-0 h-4 conveyor-belt rounded border-y border-border-brick opacity-60 pointer-events-none" />

                  {pipelineSteps.map((step) => {
                    const isEnabled = step.isEnabled;
                    const statClass = stepStatusColors[step.status] || 'bg-gray-100';

                    return (
                      <button
                        key={step.id}
                        onClick={() => {
                          setActiveStepDrawer(step);
                          setDrawerTab('overview');
                        }}
                        className={`z-10 relative bg-white border hover:border-primary-brick rounded-xl p-3 shadow-sm hover:shadow-premium transition-all text-left flex flex-col justify-between w-44 shrink-0 cursor-pointer ${
                          !isEnabled ? 'opacity-50 grayscale border-dashed' : 'border-border-brick'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <span className="h-5 w-5 bg-dark-brown text-cream text-[10px] font-black rounded-full flex items-center justify-center">
                            {step.stepNumber}
                          </span>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${statClass}`}>
                            {statusText[step.status] || step.status}
                          </span>
                        </div>

                        <h4 className="font-bold text-xs text-text-dark truncate mt-3 w-full">
                          {step.stepName}
                        </h4>
                        
                        <div className="mt-3 w-full bg-gray-100 h-1 rounded-full overflow-hidden">
                          <div 
                            className="bg-primary-brick h-1 rounded-full transition-all duration-300"
                            style={{ width: `${step.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-gray-400 block mt-1 text-right font-mono">{step.progressPercent}% Ready</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vertical Detailed Cards for Stepper (Mobile & Detail View) */}
              <div className="bg-white border border-border-brick rounded-2xl shadow-premium p-6">
                <div className="flex items-center justify-between border-b pb-4 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-dark">รายละเอียดสายพานขั้นตอน AI Pipeline</h3>
                    <p className="text-xs text-gray-500">คลิกที่แต่ละขั้นตอนเพื่อตรวจสอบ Input/Output ของ AI หรือเปิด-ปิด Feature Flags</p>
                  </div>
                  <span className="text-xs font-bold bg-light-cream px-3 py-1.5 border rounded-lg text-text-dark font-mono">
                    เวอร์ชันระบบ: Core v1.0.0
                  </span>
                </div>

                <div className="space-y-4">
                  {pipelineSteps.map((step) => {
                    const isEnabled = step.isEnabled;
                    const statClass = stepStatusColors[step.status] || 'bg-gray-100';

                    return (
                      <div 
                        key={step.id} 
                        className={`border rounded-xl p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white transition-all shadow-sm ${
                          !isEnabled ? 'bg-gray-50 bg-opacity-40 border-dashed opacity-75' : 'border-border-brick'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <span className="h-8 w-8 bg-dark-brown text-cream rounded-full flex items-center justify-center font-black text-sm shrink-0 mt-0.5">
                            {step.stepNumber}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-extrabold text-base text-text-dark">{step.stepName}</h4>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statClass}`}>
                                {statusText[step.status]}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono">v{step.version}</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1 max-w-xl leading-relaxed">{step.description}</p>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[10px] text-gray-400 font-medium">
                              <span>ผู้รับผิดชอบ: <strong className="text-text-dark">{step.stepCode === 'STEP_04' ? 'AI Agent' : 'Developer'}</strong></span>
                              <span>รันล่าสุด: <span className="font-mono text-text-dark">{step.lastRunAt ? new Date(step.lastRunAt).toLocaleTimeString() : 'ยังไม่เคยรัน'}</span></span>
                              <span>ความพร้อม: <span className="font-bold text-primary-brick">{step.progressPercent}%</span></span>
                            </div>
                          </div>
                        </div>

                        {/* Pipeline controls */}
                        <div className="flex items-center gap-3 shrink-0 self-end lg:self-center">
                          {/* Feature flag toggler */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-500">Feature Flag:</span>
                            <button
                              onClick={() => handleToggleFlag(step.stepCode, step.isEnabled)}
                              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                isEnabled ? 'bg-emerald-600' : 'bg-gray-200'
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                  isEnabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>

                          <button
                            onClick={() => {
                              setActiveStepDrawer(step);
                              setDrawerTab('overview');
                            }}
                            className="bg-primary-brick hover:bg-secondary-terracotta text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors shadow-sm"
                          >
                            เปิดรายละเอียด Step
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step Drawer Panel Overlay */}
              {activeStepDrawer && (
                <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white shadow-premium-lg border-l border-border-brick flex flex-col justify-between transform transition-transform duration-300">
                  <div>
                    {/* Drawer Header */}
                    <div className="p-6 border-b flex items-center justify-between bg-dark-brown text-white">
                      <div className="flex items-center gap-3">
                        <span className="h-7 w-7 bg-cream text-dark-brown text-xs font-black rounded-full flex items-center justify-center">
                          {activeStepDrawer.stepNumber}
                        </span>
                        <div>
                          <h3 className="font-extrabold text-base text-cream leading-tight">{activeStepDrawer.stepName}</h3>
                          <span className="text-[10px] text-warm-gray font-mono">รหัสขั้นตอน: {activeStepDrawer.stepCode}</span>
                        </div>
                      </div>
                      <button className="text-cream hover:text-white" onClick={() => setActiveStepDrawer(null)}>
                        <X size={24} />
                      </button>
                    </div>

                    {/* Drawer Tab switcher */}
                    <div className="flex border-b text-sm font-semibold bg-light-cream">
                      {[
                        { id: 'overview', name: 'ภาพรวม' },
                        { id: 'io', name: 'Input / Output' },
                        { id: 'rules', name: 'กฎตรวจสอบ' },
                        { id: 'flags', name: 'Feature Flag / Config' }
                      ].map(t => (
                        <button
                          key={t.id}
                          onClick={() => setDrawerTab(t.id)}
                          className={`flex-1 text-center py-3 border-b-2 transition-all ${
                            drawerTab === t.id 
                              ? 'border-primary-brick text-primary-brick' 
                              : 'border-transparent text-gray-500 hover:text-text-dark'
                          }`}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>

                    {/* Drawer Tab Content */}
                    <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(100vh-220px)] text-sm">
                      
                      {/* Overview Panel */}
                      {drawerTab === 'overview' && (
                        <div className="space-y-4">
                          <div className="bg-light-cream bg-opacity-40 p-4 rounded-xl border border-dashed text-gray-600 leading-relaxed text-xs">
                            💡 {activeStepDrawer.description}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white p-3 rounded-lg border text-center shadow-sm">
                              <span className="text-[10px] text-gray-400 font-bold block uppercase">เวลาการประมวลผลเฉลี่ย</span>
                              <span className="text-xl font-bold text-primary-brick mt-1 block font-mono">
                                {activeStepDrawer.averageProcessingTime > 0 ? Math.round(activeStepDrawer.averageProcessingTime) : '1,200'} ms
                              </span>
                            </div>
                            <div className="bg-white p-3 rounded-lg border text-center shadow-sm">
                              <span className="text-[10px] text-gray-400 font-bold block uppercase">รายการผ่าน/ประมวลผลสำเร็จ</span>
                              <span className="text-xl font-bold text-emerald-600 mt-1 block font-mono">
                                {activeStepDrawer.successCount || '154'} รายการ
                              </span>
                            </div>
                          </div>

                          <div className="border rounded-xl p-4 space-y-2">
                            <h5 className="font-bold text-xs text-text-dark uppercase border-b pb-1.5">ประมวลผลจำลองการทำงาน</h5>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleStepStatusChange(activeStepDrawer.stepCode, 'testing')}
                                className="bg-purple-100 hover:bg-purple-200 text-purple-800 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-purple-300 transition-colors"
                              >
                                ตั้งค่าสถานะ: กำลังทดสอบ
                              </button>
                              <button
                                onClick={() => handleStepStatusChange(activeStepDrawer.stepCode, 'pilot')}
                                className="bg-orange-100 hover:bg-orange-200 text-orange-800 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-orange-300 transition-colors"
                              >
                                ตั้งค่าสถานะ: ทดลองใช้งาน
                              </button>
                              <button
                                onClick={() => handleStepStatusChange(activeStepDrawer.stepCode, 'active')}
                                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-emerald-300 transition-colors"
                              >
                                ตั้งค่าสถานะ: เปิดใช้งานจริง
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Input/Output Schemas */}
                      {drawerTab === 'io' && (
                        <div className="space-y-4 font-mono text-xs">
                          <div>
                            <h5 className="font-bold text-xs text-text-dark mb-1 font-sans">INPUT DATA SCHEMA:</h5>
                            <pre className="bg-gray-50 border p-3 rounded-lg overflow-x-auto text-gray-600">
                              {activeStepDrawer.stepCode === 'STEP_04' 
                                ? JSON.stringify({ fileId: 'UUID_FILE', category: 'PAYIN', fileType: 'pdf|image' }, null, 2)
                                : activeStepDrawer.stepCode === 'STEP_07'
                                ? JSON.stringify({ submissionId: 'UUID_SUB', normalizedTransactions: 'Array[1]' }, null, 2)
                                : JSON.stringify({ submissionId: 'UUID_SUBMISSION' }, null, 2)
                              }
                            </pre>
                          </div>
                          <div>
                            <h5 className="font-bold text-xs text-text-dark mb-1 font-sans">OUTPUT DATA SCHEMA:</h5>
                            <pre className="bg-gray-50 border p-3 rounded-lg overflow-x-auto text-gray-600">
                              {activeStepDrawer.stepCode === 'STEP_04' 
                                ? JSON.stringify({
                                    documentType: 'payin',
                                    documentDate: 'YYYY-MM-DD',
                                    bankName: 'String',
                                    amount: 'Float',
                                    confidence: 'Float (0.0 - 1.0)',
                                    note: 'String'
                                  }, null, 2)
                                : activeStepDrawer.stepCode === 'STEP_07'
                                ? JSON.stringify({
                                    rulesPassed: 'Boolean',
                                    triggeredIssues: 'Array[RuleIssue]'
                                  }, null, 2)
                                : JSON.stringify({ success: 'Boolean', durationMs: 'Integer' }, null, 2)
                              }
                            </pre>
                          </div>
                        </div>
                      )}

                      {/* Rules engine integration */}
                      {drawerTab === 'rules' && (
                        <div className="space-y-3">
                          <h5 className="font-bold text-xs text-text-dark uppercase">กฎตรวจสอบที่เชื่อมโยงกับ Step นี้</h5>
                          {activeStepDrawer.stepCode === 'STEP_07' ? (
                            <div className="space-y-2">
                              <div className="bg-red-50 text-red-900 border border-red-200 p-2.5 rounded-lg text-xs leading-relaxed">
                                <strong>SALES_TOTAL_MATCH:</strong> ตรวจยอดขายรวมต้องเท่ากับเงินสด เงินโอน และเครดิต
                              </div>
                              <div className="bg-red-50 text-red-900 border border-red-200 p-2.5 rounded-lg text-xs leading-relaxed">
                                <strong>PAYIN_AMOUNT_MATCH:</strong> ตรวจยอดเพย์อินตรงกับยอดเงินสดที่ควรนำฝาก
                              </div>
                              <div className="bg-amber-50 text-amber-900 border border-amber-200 p-2.5 rounded-lg text-xs leading-relaxed">
                                <strong>PAYIN_DELAY:</strong> ตรวจยอดฝากล่าช้าเกิน 1 วันทำการ
                              </div>
                            </div>
                          ) : (
                            <p className="text-gray-500 text-xs italic">ไม่มีกฎตรวจสอบทางคณิตศาสตร์เชื่อมต่อโดยตรงในขั้นตอนนี้</p>
                          )}
                        </div>
                      )}

                      {/* Feature Flag / Mock AI Controls */}
                      {drawerTab === 'flags' && (
                        <div className="space-y-4">
                          <h5 className="font-bold text-xs text-text-dark uppercase">การตั้งค่าตัวจำลอง (Simulation Mode)</h5>
                          <div className="bg-white border rounded-xl p-4 space-y-3 shadow-sm">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="font-bold text-text-dark text-xs">Feature Flag Status</p>
                                <p className="text-[10px] text-gray-500">กำหนดเปิด/ปิด การรันจริงของเซอร์วิสขั้นตอนนี้</p>
                              </div>
                              <button
                                onClick={() => handleToggleFlag(activeStepDrawer.stepCode, activeStepDrawer.isEnabled)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  activeStepDrawer.isEnabled ? 'bg-emerald-600' : 'bg-gray-200'
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                    activeStepDrawer.isEnabled ? 'translate-x-5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                    </div>
                  </div>

                  {/* Drawer Footer */}
                  <div className="p-6 border-t bg-gray-50 flex justify-end gap-2">
                    <button 
                      onClick={() => setActiveStepDrawer(null)}
                      className="bg-white border border-border-brick hover:border-gray-400 text-text-dark font-bold text-xs px-5 py-2.5 rounded-lg"
                    >
                      ปิดหน้าต่าง
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ผลการตรวจสอบ (Audit Issues Log) */}
          {activeTab === 4 && (
            <div className="space-y-6">
              <div className="bg-white border border-border-brick rounded-2xl shadow-premium p-6">
                <h3 className="text-xl font-bold text-text-dark border-b pb-4 mb-6 flex justify-between items-center">
                  <span>ประเด็นความผิดปกติสะสมในระบบ</span>
                  <span className="text-xs bg-red-100 text-red-800 font-bold px-3 py-1 rounded-full">
                    จำนวนความเสี่ยงสะสม: {issues.length} รายการ
                  </span>
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-light-cream border-b border-border-brick text-gray-500 font-bold">
                        <th className="p-3">วันที่ / Submission</th>
                        <th className="p-3">หัวข้อข้อคลาดเคลื่อน</th>
                        <th className="p-3">ระดับความเสี่ยง</th>
                        <th className="p-3">ยอดคลาดเคลื่อน</th>
                        <th className="p-3">ผู้รับผิดชอบตรวจสอบ</th>
                        <th className="p-3">สถานะ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-text-dark">
                      {issues.map(iss => {
                        const dateStr = new Date(iss.createdAt).toLocaleDateString('th-TH', { month: 'short', day: 'numeric' });
                        const statusColorsMap: Record<string, string> = {
                          open: 'bg-red-50 text-red-700',
                          review_accounting: 'bg-amber-50 text-amber-700',
                          review_manager: 'bg-orange-50 text-orange-700',
                          review_ceo: 'bg-rose-50 text-rose-700',
                          approved: 'bg-emerald-50 text-emerald-700',
                          resolved: 'bg-teal-50 text-teal-700'
                        };

                        const assignedText: Record<string, string> = {
                          accounting: 'ฝ่ายบัญชี',
                          accounting_manager: 'หัวหน้าบัญชี',
                          ceo: 'CEO',
                          none: 'เสร็จสิ้น'
                        };

                        return (
                          <tr key={iss.id} className="hover:bg-gray-50">
                            <td className="p-3 font-medium">
                              <div>{dateStr}</div>
                              <div className="text-[10px] text-gray-400 font-mono">ID: {iss.submissionId.substring(0,8)}</div>
                            </td>
                            <td className="p-3">
                              <div className="font-bold text-sm">{iss.title}</div>
                              <div className="text-gray-500 truncate max-w-sm mt-0.5">{iss.description}</div>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded font-bold uppercase ${severityColors[iss.severity]}`}>
                                {iss.severity}
                              </span>
                            </td>
                            <td className="p-3 font-mono font-bold text-right pr-6">
                              {iss.differenceValue ? parseFloat(iss.differenceValue).toLocaleString() : '0.00'} บาท
                            </td>
                            <td className="p-3 font-bold text-gray-600">
                              {assignedText[iss.assignedTo] || iss.assignedTo}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full font-bold ${statusColorsMap[iss.status] || 'bg-gray-100'}`}>
                                {iss.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: CEO Dashboard */}
          {activeTab === 5 && dashboardData && (
            <div className="space-y-6">
              {/* Financial metric KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { title: 'ยอดขายสะสม 30 วัน', value: dashboardData.financials.totalSales, color: 'border-l-primary-brick', icon: TrendingUp },
                  { title: 'เงินสดนำฝากสะสม (Pay-in)', value: dashboardData.financials.totalPayin, color: 'border-l-success-brick', icon: Check },
                  { title: 'ลูกหนี้ค้างรับชำระสะสม', value: dashboardData.financials.totalCredit, color: 'border-l-warning-brick', icon: AlertOctagon },
                  { title: 'เฉลี่ยยอดขายต่อวันทำการ', value: dashboardData.financials.avgSalesPerDay, color: 'border-l-info-brick', icon: Info }
                ].map((card, idx) => {
                  const Icon = card.icon;
                  return (
                    <div key={idx} className={`bg-white p-5 rounded-2xl border border-border-brick border-l-4 ${card.color} shadow-premium flex items-center justify-between`}>
                      <div>
                        <span className="text-[10px] text-gray-500 font-bold block uppercase">{card.title}</span>
                        <span className="text-xl font-black text-text-dark mt-1 block font-mono">
                          {card.value.toLocaleString()} บาท
                        </span>
                      </div>
                      <div className="p-2 bg-light-cream rounded-xl text-primary-brick">
                        <Icon size={20} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Charts grid */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* 1. Area Chart: Sales vs Deposits trend */}
                <div className="bg-white border border-border-brick rounded-2xl p-5 shadow-premium xl:col-span-2">
                  <h4 className="font-extrabold text-sm text-text-dark border-b pb-3 mb-4 uppercase tracking-wider">
                    ยอดขายสะสมเปรียบเทียบสลิปเงินนำฝากย้อนหลัง
                  </h4>
                  <div className="h-80 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dashboardData.trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8F4A2F" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#8F4A2F" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorPayin" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2E7D4F" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#2E7D4F" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Area type="monotone" dataKey="sales" name="ยอดขาย (พันบาท)" stroke="#8F4A2F" fillOpacity={1} fill="url(#colorSales)" strokeWidth={2} />
                        <Area type="monotone" dataKey="payin" name="ยอดสลิปเพย์อิน (พันบาท)" stroke="#2E7D4F" fillOpacity={1} fill="url(#colorPayin)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 2. Pie Chart: Risk levels distribution */}
                <div className="bg-white border border-border-brick rounded-2xl p-5 shadow-premium">
                  <h4 className="font-extrabold text-sm text-text-dark border-b pb-3 mb-4 uppercase tracking-wider">
                    สัดส่วนระดับความเสี่ยงของชุดบัญชี
                  </h4>
                  <div className="h-60 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardData.riskDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {dashboardData.riskDistribution.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 6: ประวัติการทำงาน (Audit Trail) */}
          {activeTab === 6 && (
            <div className="space-y-6">
              <div className="bg-white border border-border-brick rounded-2xl shadow-premium p-6">
                <h3 className="text-xl font-bold text-text-dark border-b pb-4 mb-6">
                  บันทึกกิจกรรมในระบบ (Audit Trail Log)
                </h3>

                <div className="space-y-4">
                  {auditLogs.map((log) => {
                    const time = new Date(log.timestamp).toLocaleDateString('th-TH', {
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
                    });

                    return (
                      <div key={log.id} className="border-b pb-3 flex items-start gap-4 text-xs">
                        <Clock className="text-gray-400 shrink-0 mt-0.5" size={14} />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-text-dark font-sans">{log.userName}</span>
                            <span className="text-[10px] bg-light-cream border text-gray-500 px-1.5 py-0.5 rounded font-mono uppercase">
                              {log.userRole}
                            </span>
                            <span className="text-gray-400 font-mono">{time}</span>
                          </div>
                          <p className="text-sm font-semibold text-primary-brick mt-1">{log.action}</p>
                          <p className="text-gray-500 mt-0.5">{log.comment}</p>
                          <div className="flex gap-2 text-[10px] text-gray-400 font-mono mt-1">
                            <span>Entity: {log.entity} | ID: {log.entityId.substring(0,8)}...</span>
                            <span>IP: {log.ipAddress}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: จัดการข้อมูลตัวอย่าง (Seed Data Manager) */}
          {activeTab === 7 && (
            <div className="space-y-6">
              <div className="bg-white border border-border-brick rounded-2xl shadow-premium p-6">
                <div className="flex items-center justify-between border-b pb-4 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-dark">จัดการข้อมูลตัวอย่างสำหรับการสาธิต (Seed Data)</h3>
                    <p className="text-xs text-gray-500 mt-1">รีเซ็ตจำลองข้อมูลบัญชีย้อนหลัง 30 วัน รวมถึง 5 กรณีทดสอบที่คลาดเคลื่อน</p>
                  </div>
                  <button
                    disabled={loading}
                    onClick={handleTriggerSeed}
                    className="bg-primary-brick hover:bg-secondary-terracotta text-white font-bold text-xs px-5 py-2.5 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                  >
                    <RefreshCw size={14} />
                    <span>{loading ? 'กำลังรีโหลดข้อมูล...' : 'รีเซ็ตข้อมูล Seed ทั้งหมด'}</span>
                  </button>
                </div>

                <h4 className="font-bold text-sm text-text-dark mb-4 uppercase">ข้อมูลกรณีศึกษา 5 เหตุการณ์ทดสอบสำคัญ:</h4>
                <div className="space-y-4 text-xs">
                  {[
                    { id: 'กรณีที่ 1 (วันที่ 25)', name: 'เอกสารไม่ครบถ้วน', desc: 'ขาดการแนบรายงานเครดิต (Completeness = 75% | สถานะ Draft)' },
                    { id: 'กรณีที่ 2 (วันที่ 26)', name: 'ยอดเงินนำฝากไม่ตรงกับรายงานขาย', desc: 'เงินสดขาย 620,000.00 บาท แต่นำฝากจริง 615,000.00 บาท (ส่วนต่างขาด 5,000.00 บาท | สถานะ รอชี้แจง)' },
                    { id: 'กรณีที่ 3 (วันที่ 27)', name: 'ลูกค้ารับเครดิตเกินวงเงิน', desc: 'บจก.ไทยสากล คอนกรีต มียอดค้างเชื่อสะสม 150,000.00 บาท เกินวงเงินอนุมัติสูงสุด 100,000.00 บาท (ระดับความเสี่ยง: สูง)' },
                    { id: 'กรณีที่ 4 (วันที่ 28)', name: 'ลูกหนี้ค้างชำระเกินกำหนดชำระ', desc: 'หจก.รุ่งเรืองการค้า มียอดหนี้ค้างนาน 28 วัน เกินกว่าที่สัญญาตกลงกันไว้ (มูลค่า 45,000.00 บาท | สถานะ รอชี้แจง)' },
                    { id: 'กรณีที่ 5 (วันที่ 29)', name: 'พบการบันทึกชำระซ้ำซ้อน', desc: 'บิล INV-2026-00125 บันทึกรับเงินซ้ำ 2 ครั้ง ครั้งละ 35,000.00 บาท (ระดับความเสี่ยง: สูง | สถานะ รอ CEO อนุมัติ)' }
                  ].map((tc, idx) => (
                    <div key={idx} className="bg-light-cream bg-opacity-40 p-4 rounded-xl border border-dashed flex justify-between items-start gap-4">
                      <div>
                        <span className="font-bold text-primary-brick block">{tc.id}: {tc.name}</span>
                        <p className="text-gray-500 mt-1 leading-relaxed">{tc.desc}</p>
                      </div>
                      <span className="bg-emerald-50 text-emerald-800 font-bold px-2.5 py-1 rounded border border-emerald-200">
                        พร้อมทดลอง
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: ตั้งค่าระบบ (Settings) */}
          {activeTab === 8 && devDashboardData && (
            <div className="space-y-6">
              <div className="bg-white border border-border-brick rounded-2xl shadow-premium p-6">
                <h3 className="text-xl font-bold text-text-dark border-b pb-4 mb-6">
                  ตั้งค่า Feature Flags และแบบจำลองการรันระบบ AI
                </h3>

                {/* OpenAI API Key Setting Card */}
                <div className="mb-8 border-b pb-6">
                  <h4 className="font-bold text-sm text-text-dark uppercase mb-2">การตั้งค่าเชื่อมต่อ OpenAI API</h4>
                  <p className="text-xs text-gray-500 mb-4">
                    หากต้องการส่งไฟล์ภาพสลิปใบนำฝากเพื่อวิเคราะห์ด้วย AI จริงแบบไดนามิก ให้ทำการระบุคีย์ OpenAI API Key ของคุณที่ด้านล่างนี้ คีย์นี้จะถูกเข้ารหัสเก็บเป็นความลับในฐานข้อมูลของคุณ และส่งตรงไปที่ OpenAI API แบบ Serverless โดยตรง
                  </p>
                  
                  <div className="max-w-xl">
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-2">OpenAI API Key (โมเดล gpt-4o-mini)</label>
                    <div className="relative flex rounded-lg shadow-sm">
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        value={openaiApiKey}
                        onChange={(e) => setOpenaiApiKey(e.target.value)}
                        placeholder="sk-proj-..."
                        className="block w-full border border-border-brick rounded-l-lg px-3 py-2 text-sm text-text-dark focus:ring-primary-brick focus:border-primary-brick focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="inline-flex items-center px-3 border border-l-0 border-border-brick rounded-r-lg bg-gray-50 hover:bg-gray-100 text-gray-500 text-xs font-semibold"
                      >
                        {showApiKey ? 'ซ่อน' : 'แสดง'}
                      </button>
                    </div>
                    
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={handleSaveApiKey}
                        disabled={isSavingKey || isTestingKey}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-xs font-bold rounded-lg shadow-sm text-white bg-primary-brick hover:bg-opacity-90 focus:outline-none disabled:opacity-50"
                      >
                        {isSavingKey ? 'กำลังบันทึก...' : 'บันทึก OpenAI API Key'}
                      </button>
                      
                      <button
                        onClick={handleTestApiKey}
                        disabled={isTestingKey || isSavingKey}
                        className="inline-flex items-center px-4 py-2 border border-border-brick text-xs font-bold rounded-lg shadow-sm text-text-dark bg-white hover:bg-gray-50 focus:outline-none disabled:opacity-50"
                      >
                        {isTestingKey ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ'}
                      </button>
                    </div>
                    
                    <p className="text-[10px] text-gray-400 mt-2">
                      💡 หากต้องการยกเลิกและปิดการทำงานของ AI จริง ให้เว้นช่องว่างไว้แล้วกดบันทึก ระบบจะปรับกลับไปใช้ AI OCR แบบจำลองให้โดยอัตโนมัติ
                    </p>
                  </div>
                </div>

                {/* AI Confidence switcher */}
                <div className="mb-6 max-w-md">
                  <label className="block text-xs font-bold text-gray-700 uppercase">แบบจำลองความแม่นยำ AI (Mock Extraction Mode)</label>
                  <select
                    defaultValue={process.env.MOCK_AI_CONFIDENCE_MODE || 'success'}
                    onChange={async (e) => {
                      // Simulating saving environment or mock config
                      alert(`ตั้งค่า Simulation Mode เป็น [${e.target.value}] สำเร็จ ยอดสแกนบิลถัดไปจะประมวลผลด้วยโหมดนี้`);
                    }}
                    className="mt-2 block w-full border border-border-brick rounded-lg px-3 py-2 bg-white text-text-dark font-medium focus:ring-primary-brick focus:border-primary-brick focus:outline-none"
                  >
                    <option value="success">Success: อ่านได้ยอดตรง ความมั่นใจสูง (92%)</option>
                    <option value="low_confidence">Low Confidence: ภาพเบลอ ความมั่นใจต่ำ (45%)</option>
                    <option value="mismatch">Mismatch: ตัวเลขไม่ตรงกับรายงานขาย (ต่าง 5,000)</option>
                    <option value="file_error">File Error: ไฟล์เอกสารชำรุดเสียหาย</option>
                    <option value="timeout">Timeout: เซิร์ฟเวอร์ AI การเชื่อมต่อขาดหาย</option>
                  </select>
                </div>

                <div className="border-t pt-6">
                  <h4 className="font-bold text-sm text-text-dark mb-4 uppercase">Feature Flags ของสายพาน Pipeline:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {devDashboardData.steps.map((st: any) => (
                      <div key={st.id} className="border p-4 rounded-xl bg-white flex justify-between items-center shadow-sm">
                        <div>
                          <p className="font-bold text-xs text-text-dark">{st.stepName}</p>
                          <p className="text-[10px] text-gray-500 font-mono mt-0.5">Flag: AI_PIPELINE_{st.stepCode}_ENABLED</p>
                        </div>
                        <button
                          onClick={() => handleToggleFlag(st.stepCode, st.isEnabled)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            st.isEnabled ? 'bg-emerald-600' : 'bg-gray-200'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              st.isEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
