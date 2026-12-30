import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  School, 
  Calendar, 
  Award, 
  RotateCcw, 
  Save, 
  CheckCircle2, 
  Download, 
  ShieldCheck,
  Building,
  KeyRound,
  Plus,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Search,
  Users,
  GraduationCap,
  UserCheck,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Share2,
  Lock,
  Cloud,
  Database,
  UploadCloud,
  CheckCircle,
  Upload,
  Image as ImageIcon,
  X,
  FileText,
  Square,
  ExternalLink
} from 'lucide-react';
import { AppSettings, Role, User, Student, Teacher } from '../types';
import { storageService } from '../services/storageService';
import { AvatarBadge } from './AvatarBadge';
import { useConfirm } from './ConfirmDialog';

interface SettingsViewProps {
  settings: AppSettings;
  userRole: Role;
  onRefreshData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  userRole,
  onRefreshData
}) => {
  const confirmDialog = useConfirm();
  const [formData, setFormData] = useState<AppSettings>({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'users' | 'database'>('database');
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudStatusMsg, setCloudStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // User Management state
  const [usersList, setUsersList] = useState<User[]>(() => storageService.getUsers());
  const [allStudents, setAllStudents] = useState<Student[]>(() => storageService.getStudents());
  const [allTeachers, setAllTeachers] = useState<Teacher[]>(() => storageService.getTeachers());
  
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'guru' | 'wali' | 'admin'>('all');
  const [userSearchTerm, setUserSearchTerm] = useState('');
  
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState<{
    id: string;
    name: string;
    username: string;
    password: string;
    email: string;
    role: Role;
    title: string;
    phone: string;
    teacherId?: string;
    studentId?: string;
  }>({
    id: '',
    name: '',
    username: '',
    password: '',
    email: '',
    role: 'guru',
    title: '',
    phone: '',
    teacherId: undefined,
    studentId: undefined
  });
  
  const [showPass, setShowPass] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<{ [key: string]: boolean }>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [userMsg, setUserMsg] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.saveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  useEffect(() => {
    setFormData({ ...settings });
  }, [settings]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.9);
          const updated = { ...formData, customLogoUrl: compressed };
          setFormData(updated);
          storageService.saveSettings(updated);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
          onRefreshData();
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    const updated = { ...formData, customLogoUrl: '' };
    setFormData(updated);
    storageService.saveSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  const handleYayasanLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.9);
          const updated = { ...formData, yayasanLogoUrl: compressed };
          setFormData(updated);
          storageService.saveSettings(updated);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
          onRefreshData();
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveYayasanLogo = () => {
    const updated = { ...formData, yayasanLogoUrl: '' };
    setFormData(updated);
    storageService.saveSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  const handleRaportFrameUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 1200;
        const maxHeight = 1800;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png');
          const updated = { ...formData, raportFrameUrl: compressed };
          setFormData(updated);
          storageService.saveSettings(updated);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
          onRefreshData();
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveRaportFrame = () => {
    const updated = { ...formData, raportFrameUrl: '' };
    setFormData(updated);
    storageService.saveSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  const handleBismillahUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 800;
        const maxHeight = 300;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png');
          const updated = { ...formData, bismillahImgUrl: compressed };
          setFormData(updated);
          storageService.saveSettings(updated);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
          onRefreshData();
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBismillah = () => {
    const updated = { ...formData, bismillahImgUrl: '' };
    setFormData(updated);
    storageService.saveSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  const handleHeadmasterSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 500;
        const maxHeight = 250;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.95);
          const updated = { ...formData, headmasterSignatureUrl: compressed };
          setFormData(updated);
          storageService.saveSettings(updated);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
          onRefreshData();
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveHeadmasterSignature = () => {
    const updated = { ...formData, headmasterSignatureUrl: '' };
    setFormData(updated);
    storageService.saveSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  const handleTahfizhCoordinatorSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 500;
        const maxHeight = 250;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.95);
          const updated = { ...formData, tahfizhCoordinatorSignatureUrl: compressed };
          setFormData(updated);
          storageService.saveSettings(updated);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 3000);
          onRefreshData();
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveTahfizhCoordinatorSignature = () => {
    const updated = { ...formData, tahfizhCoordinatorSignatureUrl: '' };
    setFormData(updated);
    storageService.saveSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
    onRefreshData();
  };

  const handleToggleVisiblePassword = (userId: string) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const handleCopyCredentials = (u: User) => {
    const text = `*AKUN LOGIN TAHFIZH SMPI AL AZHAR 21*\nNama: ${u.name}\nRole: ${u.role === 'admin' ? 'Administrator' : u.role === 'guru' ? 'Guru Pengampu' : 'Siswa / Wali Santri'}\nUsername: ${u.username || u.email}\nKata Sandi: ${u.password || 'santri21'}\nLink Website: ${window.location.origin}`;
    navigator.clipboard.writeText(text);
    setCopiedId(u.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleOpenAddUser = () => {
    setUserForm({
      id: `usr-${Date.now()}`,
      name: '',
      username: '',
      password: 'guru21',
      email: '',
      role: 'guru',
      title: '',
      phone: '',
      teacherId: undefined,
      studentId: undefined
    });
    setEditingUser(null);
    setUserModalOpen(true);
    setUserMsg(null);
  };

  const handleOpenEditUser = (u: User) => {
    setUserForm({
      id: u.id,
      name: u.name,
      username: u.username || u.id,
      password: u.password || (u.role === 'admin' ? 'admin21' : u.role === 'guru' ? 'guru21' : 'santri21'),
      email: u.email || '',
      role: u.role,
      title: u.title || '',
      phone: u.phone || '',
      teacherId: u.teacherId,
      studentId: u.studentId
    });
    setEditingUser(u);
    setUserModalOpen(true);
    setUserMsg(null);
  };

  const handleSelectStudentForAccount = (studentId: string) => {
    const st = allStudents.find(s => s.id === studentId);
    if (!st) return;
    setUserForm(prev => ({
      ...prev,
      name: `${st.name} (${st.nickname || 'Santri'})`,
      username: st.nis,
      password: prev.password || 'santri21',
      email: st.parentEmail || `${st.nis}@santri.smpialazhar21.sch.id`,
      role: 'wali',
      title: `Wali Santri / Siswa (${st.parentName || st.name})`,
      phone: st.parentPhone || '',
      studentId: st.id,
      teacherId: undefined
    }));
  };

  const handleSelectTeacherForAccount = (teacherId: string) => {
    const tch = allTeachers.find(t => t.id === teacherId);
    if (!tch) return;
    const cleanUsername = tch.email ? tch.email.split('@')[0].toLowerCase() : `guru.${tch.nip.slice(-4)}`;
    setUserForm(prev => ({
      ...prev,
      name: tch.name,
      username: cleanUsername,
      password: prev.password || 'guru21',
      email: tch.email || `${cleanUsername}@smpialazhar21.sch.id`,
      role: 'guru',
      title: `Guru Pengampu (${tch.specialization})`,
      phone: tch.phone || '',
      teacherId: tch.id,
      studentId: undefined
    }));
  };

  const handleGenerateRandomPass = (type: Role) => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    let newPass = '';
    if (type === 'admin') newPass = `admin${randomSuffix}`;
    else if (type === 'guru') newPass = `guru${randomSuffix}`;
    else newPass = `santri${randomSuffix}`;
    setUserForm(prev => ({ ...prev, password: newPass }));
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.username || !userForm.password || !userForm.name) {
      setUserMsg('Nama, Username, dan Kata Sandi wajib diisi.');
      return;
    }

    const updated: User = {
      id: userForm.id || `usr-${Date.now()}`,
      name: userForm.name,
      username: userForm.username.trim().toLowerCase(),
      password: userForm.password.trim(),
      email: userForm.email || `${userForm.username.toLowerCase()}@smpialazhar21.sch.id`,
      role: userForm.role,
      avatar: editingUser?.avatar || '',
      title: userForm.title,
      phone: userForm.phone,
      teacherId: userForm.teacherId,
      studentId: userForm.studentId
    };

    storageService.saveUser(updated);
    setUsersList(storageService.getUsers());
    setUserModalOpen(false);
    onRefreshData();
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (id === 'usr-admin') {
      setSyncNotice('Akun Administrator Utama tidak boleh dihapus.');
      setTimeout(() => setSyncNotice(null), 4000);
      return;
    }
    const ok = await confirmDialog({
      title: 'Yakin Ingin Menghapus Akun Pengguna?',
      message: 'Pengguna yang dihapus tidak akan dapat login kembali ke aplikasi.',
      itemName: name,
      confirmLabel: 'Ya, Hapus Akun'
    });
    if (ok) {
      storageService.deleteUser(id);
      setUsersList(storageService.getUsers());
      onRefreshData();
    }
  };

  const handleSyncAllAccounts = () => {
    const result = storageService.syncAllAccounts();
    setUsersList(storageService.getUsers());
    setSyncNotice(`Berhasil menyinkronkan! ${result.totalCreated} akun baru dibuat. Total ${result.totalUsers} akun siap digunakan.`);
    setTimeout(() => setSyncNotice(null), 4000);
    onRefreshData();
  };

  const handleResetData = async () => {
    const ok = await confirmDialog({
      title: 'Reset Seluruh Data Aplikasi?',
      message: 'PERINGATAN: Apakah Anda yakin ingin mereset seluruh data aplikasi ke data contoh awal?',
      note: 'Seluruh data santri, guru, setoran, Ummi, dan pengaturan saat ini akan diganti dengan data awal.',
      confirmLabel: 'Ya, Reset Semua Data',
      variant: 'warning'
    });
    if (ok) {
      storageService.resetToInitial();
      onRefreshData();
      setUsersList(storageService.getUsers());
      setAllStudents(storageService.getStudents());
      setAllTeachers(storageService.getTeachers());
      setCloudStatusMsg({ type: 'success', text: 'Data berhasil direset ke pengaturan awal.' });
    }
  };

  const handleExportBackup = () => {
    const data = {
      students: storageService.getStudents(),
      teachers: storageService.getTeachers(),
      classes: storageService.getClasses(),
      records: storageService.getMemorizationRecords(),
      ummiRecords: storageService.getUmmiRecords(),
      targets: storageService.getTargets(),
      settings: storageService.getSettings(),
      users: storageService.getUsers(),
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_tahfizh_smpia21_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  // Filtered Users List
  const filteredUsers = usersList.filter(u => {
    const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const term = userSearchTerm.toLowerCase().trim();
    const matchSearch = !term || 
      u.name.toLowerCase().includes(term) ||
      (u.username && u.username.toLowerCase().includes(term)) ||
      (u.email && u.email.toLowerCase().includes(term)) ||
      (u.phone && u.phone.includes(term)) ||
      (u.title && u.title.toLowerCase().includes(term));
    return matchRole && matchSearch;
  });

  const countAdmin = usersList.filter(u => u.role === 'admin').length;
  const countGuru = usersList.filter(u => u.role === 'guru').length;
  const countSiswa = usersList.filter(u => u.role === 'wali').length;

  return (
    <div className="space-y-6 animate-in fade-in max-w-5xl pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 flex items-center gap-2.5">
            <div className="p-2 bg-slate-900 rounded-xl text-[#D4AF37]">
              <Settings className="w-5 h-5" />
            </div>
            Pengaturan Sistem & Manajemen Akun
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Konfigurasi profil sekolah, tahun ajaran aktif, KKM, serta manajemen username dan kata sandi Guru & Siswa
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('database')}
            className={`px-3.5 py-2 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'database' ? 'bg-[#1E293B] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cloud className="w-3.5 h-3.5 text-[#D4AF37]" />
            Cloud Database (Multi-Device)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-2 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'users' ? 'bg-[#1E293B] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
            Akun Login & Password ({usersList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-3.5 py-2 rounded-lg font-semibold transition cursor-pointer ${
              activeTab === 'general' ? 'bg-[#1E293B] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profil Sekolah & KKM
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Pengaturan sistem berhasil disimpan!
        </div>
      )}

      {syncNotice && (
        <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-xl flex items-center gap-2 text-xs text-sky-800 font-semibold animate-in fade-in">
          <Sparkles className="w-4 h-4 text-sky-600" />
          {syncNotice}
        </div>
      )}

      {/* TAB 0: CLOUD DATABASE MULTI-DEVICE */}
      {activeTab === 'database' && (
        <div className="space-y-5">
          {/* Cloud Database Status Card */}
          <div className="bg-gradient-to-r from-[#1E293B] to-slate-900 rounded-2xl p-6 text-white border border-slate-800 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                {storageService.isQuotaExceeded() ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold border border-amber-500/30">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    Batas Kuota Harian Tercapai (Mode Penyimpanan Lokal Aktif)
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Cloud Database Firestore Aktif & Terhubung
                  </div>
                )}
                <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-[#D4AF37]" />
                  Sinkronisasi Realtime Seluruh Perangkat
                </h2>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Semua input data siswa, setoran hafalan harian, buku induk, dan nilai yang dimasukkan oleh guru di HP maupun Laptop akan langsung tersimpan di Cloud Database Online dan sinkron secara otomatis.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={isCloudSyncing}
                  onClick={async () => {
                    setIsCloudSyncing(true);
                    setCloudStatusMsg(null);
                    storageService.clearQuotaStatus();
                    const res = await storageService.initCloudSync(true);
                    setIsCloudSyncing(false);
                    if (res.success) {
                      setCloudStatusMsg({ type: 'success', text: res.message });
                      onRefreshData();
                      setUsersList(storageService.getUsers());
                      setAllStudents(storageService.getStudents());
                      setAllTeachers(storageService.getTeachers());
                    } else {
                      setCloudStatusMsg({ type: 'error', text: res.message });
                    }
                  }}
                  className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#c49f2e] text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition shadow-sm active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                  <span>{isCloudSyncing ? 'Sedang Menyinkronkan...' : 'Sinkronkan Data Cloud Sekarang'}</span>
                </button>

                <button
                  type="button"
                  disabled={isCloudSyncing}
                  onClick={async () => {
                    const ok = await confirmDialog({
                      title: 'Timpa Data Cloud dari Perangkat Ini?',
                      message: 'Apakah Anda yakin ingin mengunggah dan menimpa seluruh data Cloud dengan data yang ada di perangkat ini?',
                      note: 'Perubahan di perangkat lain yang belum disinkronkan dapat tertimpa.',
                      confirmLabel: 'Ya, Unggah & Timpa',
                      variant: 'warning'
                    });
                    if (ok) {
                      setIsCloudSyncing(true);
                      setCloudStatusMsg(null);
                      const res = await storageService.uploadAllToCloud();
                      setIsCloudSyncing(false);
                      if (res.success) {
                        setCloudStatusMsg({ type: 'success', text: res.message });
                        onRefreshData();
                      } else {
                        setCloudStatusMsg({ type: 'error', text: res.message });
                      }
                    }
                  }}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition border border-slate-700 active:scale-95 disabled:opacity-50"
                >
                  <UploadCloud className="w-4 h-4 text-sky-400" />
                  <span>Unggah Data Lokal ke Cloud</span>
                </button>
              </div>
            </div>

            {cloudStatusMsg && (
              <div className={`mt-4 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                cloudStatusMsg.type === 'success' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}>
                {cloudStatusMsg.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <ShieldCheck className="w-4 h-4 text-rose-400" />}
                {cloudStatusMsg.text}
              </div>
            )}
          </div>

          {/* QUOTA WARNING ALERT BOX (IF QUOTA EXCEEDED) */}
          {storageService.isQuotaExceeded() && (
            <div className="p-5 bg-amber-50 border border-amber-300 rounded-2xl text-slate-800 shadow-xs space-y-3">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0 text-amber-800 shadow-xs">
                  <Database className="w-5 h-5 text-amber-800" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      Batas Kuota Harian Firebase Tercapai (Spark Free Tier)
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
                      Penyimpanan Lokal Aktif
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    Batas kuota pembacaan harian Firebase Firestore (Spark Free Tier: 50.000 read units per hari) telah tercapai untuk proyek ini.
                    Seluruh fungsionalitas aplikasi (pencatatan setoran hafalan, mutasi nilai Ummi, pengelolaan santri, dan cetak rapor) <strong>tetap berfungsi normal menggunakan penyimpanan lokal (offline cache) di perangkat Anda</strong>. Kuota gratis harian akan di-reset otomatis besok hari oleh Firebase.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <a
                      href={storageService.getQuotaInfo().upgradeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-xs transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka Upgrade Database di Firebase Console</span>
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        storageService.clearQuotaStatus();
                        setIsCloudSyncing(true);
                        const res = await storageService.initCloudSync(true);
                        setIsCloudSyncing(false);
                        setCloudStatusMsg({
                          type: res.success ? 'success' : 'error',
                          text: res.message
                        });
                        onRefreshData();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs border border-slate-300 transition cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                      <span>Reset & Coba Sambungkan Ulang</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Cloud Info Detail */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="p-2 w-fit bg-amber-50 rounded-xl text-[#8C7015]">
                <Database className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">Penyimpanan Terpusat</h3>
              <p className="text-slate-500 leading-relaxed">
                Data disimpan di database Google Cloud Firestore berkecepatan tinggi dengan proteksi enkripsi SSL/TLS.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="p-2 w-fit bg-emerald-50 rounded-xl text-emerald-700">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">Multi-User & Multi-Device</h3>
              <p className="text-slate-500 leading-relaxed">
                Guru, Wali Santri, dan Admin dapat membuka web dari HP, tablet, atau laptop kantor mana pun dengan data yang selalu sama.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="p-2 w-fit bg-sky-50 rounded-xl text-sky-700">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">Real-time Listener</h3>
              <p className="text-slate-500 leading-relaxed">
                Ketika guru memasukkan setoran santri di kelas, data langsung terupdate detik itu juga di portal wali santri dan laporan admin.
              </p>
            </div>
          </div>

          {/* Security Status & Anti-Phishing Tips */}
          <div className="bg-white p-5 rounded-2xl border border-emerald-200/80 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Status Pengamanan Aplikasi & Tips Anti-Phishing
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Perlindungan berlapis aktif untuk menjaga data santri, nilai hafalan, dan akun sekolah dari penyusupan skrip berbahaya, spam judi online, maupun upaya phishing.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  Proteksi Aktif di Aplikasi
                </p>
                <ul className="space-y-1 text-slate-600 leading-relaxed list-disc list-inside">
                  <li>Penyaringan otomatis terhadap skrip berbahaya, tautan palsu, dan teks spam judi online sebelum masuk ke database.</li>
                  <li>Penguncian sementara 60 detik setelah 5 kali salah kata sandi untuk mencegah tebak sandi otomatis.</li>
                  <li>Penghapusan kata sandi lintas-akun & penyimpanan sesi tanpa kata sandi mentah di browser.</li>
                  <li>Keluar otomatis setelah 2 jam tidak aktif & firewall daftar koleksi resmi di Cloud Firestore.</li>
                  <li>Pencegahan pengindeksan mesin pencari (anti-spam SEO) dan proteksi tautan eksternal.</li>
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                  Panduan Keamanan Admin & Guru
                </p>
                <ul className="space-y-1 text-amber-950/85 leading-relaxed list-disc list-inside">
                  <li>Pastikan selalu mengakses aplikasi melalui alamat resmi sekolah (HTTPS).</li>
                  <li>Gunakan kata sandi kuat dan berbeda untuk setiap akun Admin dan Guru (minimal 8 karakter kombinasi huruf & angka).</li>
                  <li>Jangan klik tautan login yang dikirim lewat pesan pribadi atau grup tidak resmi.</li>
                  <li>Lakukan ekspor backup berkala dari menu Pengaturan dan simpan di penyimpanan resmi sekolah.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: USER ACCOUNTS & PASSWORD MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-4">

          {/* Stat Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div 
              onClick={() => setUserRoleFilter('all')}
              className={`p-3.5 rounded-xl border cursor-pointer transition ${
                userRoleFilter === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Total Akun</span>
                <Users className={`w-4 h-4 ${userRoleFilter === 'all' ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
              </div>
              <p className="text-2xl font-extrabold mt-1">{usersList.length}</p>
              <p className={`text-[10px] mt-0.5 ${userRoleFilter === 'all' ? 'text-slate-300' : 'text-slate-400'}`}>Semua hak akses</p>
            </div>

            <div 
              onClick={() => setUserRoleFilter('guru')}
              className={`p-3.5 rounded-xl border cursor-pointer transition ${
                userRoleFilter === 'guru' ? 'bg-emerald-800 text-white border-emerald-800' : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Guru Tahfizh</span>
                <GraduationCap className={`w-4 h-4 ${userRoleFilter === 'guru' ? 'text-emerald-300' : 'text-emerald-600'}`} />
              </div>
              <p className="text-2xl font-extrabold mt-1">{countGuru}</p>
              <p className={`text-[10px] mt-0.5 ${userRoleFilter === 'guru' ? 'text-emerald-200' : 'text-slate-400'}`}>Pengampu Halaqah</p>
            </div>

            <div 
              onClick={() => setUserRoleFilter('wali')}
              className={`p-3.5 rounded-xl border cursor-pointer transition ${
                userRoleFilter === 'wali' ? 'bg-amber-800 text-white border-amber-800' : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Siswa / Wali</span>
                <UserCheck className={`w-4 h-4 ${userRoleFilter === 'wali' ? 'text-amber-300' : 'text-amber-600'}`} />
              </div>
              <p className="text-2xl font-extrabold mt-1">{countSiswa}</p>
              <p className={`text-[10px] mt-0.5 ${userRoleFilter === 'wali' ? 'text-amber-200' : 'text-slate-400'}`}>Portal Pantauan</p>
            </div>

            <div 
              onClick={() => setUserRoleFilter('admin')}
              className={`p-3.5 rounded-xl border cursor-pointer transition ${
                userRoleFilter === 'admin' ? 'bg-purple-900 text-white border-purple-900' : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Administrator</span>
                <ShieldCheck className={`w-4 h-4 ${userRoleFilter === 'admin' ? 'text-purple-300' : 'text-purple-600'}`} />
              </div>
              <p className="text-2xl font-extrabold mt-1">{countAdmin}</p>
              <p className={`text-[10px] mt-0.5 ${userRoleFilter === 'admin' ? 'text-purple-200' : 'text-slate-400'}`}>Akses Penuh</p>
            </div>
          </div>

          {/* Action and Search Toolbar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={userSearchTerm}
                onChange={(e) => setUserSearchTerm(e.target.value)}
                placeholder="Cari berdasarkan nama, NIS, username, atau email..."
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/data_user_tahfizh.csv"
                download="data_user_tahfizh.csv"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                title="Download CSV seluruh data user tahfizh (nama,pengguna,peran,nis,nisn,kelas,term,nama_ortu,no_hp)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV User Tahfizh</span>
              </a>

              <button
                type="button"
                onClick={handleSyncAllAccounts}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer border border-slate-200"
                title="Buat akun otomatis untuk semua guru dan siswa yang belum terdaftar"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                <span>Otomatis Buat Akun Guru & Siswa</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddUser}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#D4AF37]" />
                <span>Tambah Akun Baru</span>
              </button>
            </div>
          </div>

          {/* User Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Nama & Profil Pengguna</th>
                    <th className="p-3.5">Hak Akses (Role)</th>
                    <th className="p-3.5">Username Login</th>
                    <th className="p-3.5">Kata Sandi (Password)</th>
                    <th className="p-3.5 text-center">Salin Akun</th>
                    <th className="p-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        Tidak ada akun yang sesuai dengan pencarian atau filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isPassVisible = !!visiblePasswords[u.id];
                      const plainPass = u.password || (
                        u.role === 'admin' ? 'admin21' : u.role === 'guru' ? 'guru21' : 'santri21'
                      );

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70 transition">
                          
                          {/* Name & Avatar */}
                          <td className="p-3.5">
                            <div className="flex items-center gap-2.5">
                              <AvatarBadge
                                name={u.name}
                                photoUrl={u.avatar}
                                role={u.role}
                                size="sm"
                                className="shrink-0"
                              />
                              <div>
                                <p className="font-bold text-slate-900">{u.name}</p>
                                <p className="text-[11px] text-slate-400 line-clamp-1">
                                  {u.title || u.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Role Badge */}
                          <td className="p-3.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              u.role === 'admin'
                                ? 'bg-slate-900 text-[#D4AF37]'
                                : u.role === 'guru'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}>
                              {u.role === 'admin' ? 'Admin' : u.role === 'guru' ? 'Guru' : 'Siswa / Wali'}
                            </span>
                          </td>

                          {/* Username */}
                          <td className="p-3.5">
                            <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                              {u.username || u.email.split('@')[0]}
                            </span>
                          </td>

                          {/* Password */}
                          <td className="p-3.5">
                            <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                              <span className="font-mono font-bold text-slate-700 select-all">
                                {isPassVisible ? plainPass : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleVisiblePassword(u.id)}
                                className="text-slate-400 hover:text-slate-700 transition cursor-pointer p-0.5"
                                title={isPassVisible ? "Sembunyikan Kata Sandi" : "Lihat Kata Sandi"}
                              >
                                {isPassVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>

                          {/* Copy Credential for WA */}
                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleCopyCredentials(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                copiedId === u.id
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                              }`}
                              title="Salin username & kata sandi untuk dikirim ke WhatsApp guru atau orang tua"
                            >
                              {copiedId === u.id ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Tersalin!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 text-slate-500" />
                                  <span>Salin</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditUser(u)}
                                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer flex items-center gap-1 border border-slate-200"
                                title="Ubah Password & Edit Akun"
                              >
                                <Edit2 className="w-3.5 h-3.5 text-slate-700" />
                                <span className="text-[11px] font-bold">Ubah Sandi</span>
                              </button>
                              {u.id !== 'usr-admin' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id, u.name)}
                                  className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer border border-transparent hover:border-red-200"
                                  title="Hapus Akun"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>

                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: GENERAL SETTINGS */}
      {activeTab === 'general' && (
        <form onSubmit={handleSave} className="space-y-6">
          {/* School Profile */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="font-bold text-slate-800 text-sm">Identitas Sekolah / Lembaga</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Sekolah</label>
                <input
                  type="text"
                  value={formData.schoolName}
                  onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subjudul / Tagline Sistem</label>
                <input
                  type="text"
                  value={formData.schoolSubtitle || ''}
                  onChange={(e) => setFormData({ ...formData, schoolSubtitle: e.target.value })}
                  placeholder="Sistem Pencatatan & Monitoring Tahfizh Al-Qur'an"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Alamat Lengkap Sekolah</label>
                <input
                  type="text"
                  value={formData.schoolAddress || ''}
                  onChange={(e) => setFormData({ ...formData, schoolAddress: e.target.value })}
                  placeholder="Jl. Al-Azhar No. 21, Solo Baru, Sukoharjo"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Raport & Official Signatures Settings */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileText className="w-4 h-4 text-[#D4AF37]" />
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Pengaturan Format & Tanda Tangan Raport</h3>
                <p className="text-[11px] text-slate-500">Data ini akan otomatis disinkronkan ke area tanda tangan dan tanggal terbit lembar raport santri.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Raport (Tempat & Tanggal)</label>
                <input
                  type="text"
                  value={formData.raportDate || ''}
                  onChange={(e) => setFormData({ ...formData, raportDate: e.target.value })}
                  placeholder="Sukoharjo, 20 Desember 2026"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">Format: Nama Kota, Tanggal Bulan Tahun (contoh: Sukoharjo, 20 Desember 2026). Dicetak di atas tanda tangan Koordinator Tahfizh.</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Kepala Sekolah</label>
                <input
                  type="text"
                  value={formData.headmasterName || formData.principalName || ''}
                  onChange={(e) => setFormData({ ...formData, headmasterName: e.target.value, principalName: e.target.value })}
                  placeholder="H. M. Ridwan, M.Pd.I"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIK / NIP Kepala Sekolah</label>
                <input
                  type="text"
                  value={formData.headmasterNik || ''}
                  onChange={(e) => setFormData({ ...formData, headmasterNik: e.target.value })}
                  placeholder="01.0125"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Koordinator Tahfizh</label>
                <input
                  type="text"
                  value={formData.tahfizhCoordinator || ''}
                  onChange={(e) => setFormData({ ...formData, tahfizhCoordinator: e.target.value })}
                  placeholder="Sekar Ningtyas Dewi Pratiwi, S.Pd"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIK / NIP Koordinator Tahfizh</label>
                <input
                  type="text"
                  value={formData.tahfizhCoordinatorNik || ''}
                  onChange={(e) => setFormData({ ...formData, tahfizhCoordinatorNik: e.target.value })}
                  placeholder="02.0367"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Tanda Tangan Digital Online Kepala Sekolah */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Tanda Tangan Digital Kepala Sekolah (Online Signature)</h3>
                  <p className="text-[11px] text-slate-500">Disematkan otomatis di atas nama & NIK Kepala Sekolah pada lembar cetak raport & unduh PDF.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-1">
              <div className="w-40 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {formData.headmasterSignatureUrl?.trim() ? (
                  <img
                    src={formData.headmasterSignatureUrl.trim()}
                    alt="TTD Kepala Sekolah"
                    className="w-full h-full object-contain p-2"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <FileText className="w-6 h-6 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Belum Ada TTD</span>
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Upload TTD Kepsek (PNG)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleHeadmasterSignatureUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.headmasterSignatureUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveHeadmasterSignature}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus TTD</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Format yang didukung: <strong>PNG, JPG, WebP</strong>. Disarankan gambar dengan latar transparan (PNG transparan) agar rapi di atas garis nama.
                </p>
              </div>
            </div>
          </div>

          {/* Tanda Tangan Digital Online Koordinator Tahfizh */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Tanda Tangan Digital Koordinator Tahfizh (Online Signature)</h3>
                  <p className="text-[11px] text-slate-500">Disematkan otomatis di atas nama & NIK Koordinator Tahfizh pada lembar cetak raport & unduh PDF.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-1">
              <div className="w-40 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {formData.tahfizhCoordinatorSignatureUrl?.trim() ? (
                  <img
                    src={formData.tahfizhCoordinatorSignatureUrl.trim()}
                    alt="TTD Koordinator Tahfizh"
                    className="w-full h-full object-contain p-2"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <FileText className="w-6 h-6 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Belum Ada TTD</span>
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Upload TTD Koordinator (PNG)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleTahfizhCoordinatorSignatureUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.tahfizhCoordinatorSignatureUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveTahfizhCoordinatorSignature}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus TTD</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Format yang didukung: <strong>PNG, JPG, WebP</strong>. Disarankan gambar dengan latar transparan (PNG transparan) agar rapi di atas garis nama.
                </p>
              </div>
            </div>
          </div>

          {/* School Logo Upload (Kiri Kop) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Logo Resmi Sekolah (Kiri Kop Raport & Navbar)</h3>
                  <p className="text-[11px] text-slate-500">Logo ini otomatis tampil pada menu login, pojok kiri atas dashboard/navbar, dan posisi kiri kop raport cetak.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-1">
              {/* Logo Preview */}
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {formData.customLogoUrl?.trim() ? (
                  <img
                    src={formData.customLogoUrl.trim()}
                    alt="Logo Sekolah"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Belum Ada Logo</span>
                  </div>
                )}
              </div>

              {/* Upload & Action Controls */}
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Upload Logo Sekolah</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.customLogoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus Logo</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Format yang didukung: <strong>PNG, JPG, SVG, WebP</strong>. Disarankan gambar dengan latar belakang transparan.
                </p>
              </div>
            </div>
          </div>

          {/* Yayasan Logo Upload (Kanan Kop Raport) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Logo Yayasan (Sebelah Kanan Kop Raport)</h3>
                  <p className="text-[11px] text-slate-500">Logo yayasan/lembaga penaung yang tampil di sisi kanan atas kop raport santri. Diupload manual oleh admin.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-1">
              {/* Logo Preview */}
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {formData.yayasanLogoUrl?.trim() ? (
                  <img
                    src={formData.yayasanLogoUrl.trim()}
                    alt="Logo Yayasan"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Belum Ada Logo Yayasan</span>
                  </div>
                )}
              </div>

              {/* Upload & Action Controls */}
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Upload Logo Yayasan</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleYayasanLogoUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.yayasanLogoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveYayasanLogo}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus Logo Yayasan</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Format yang didukung: <strong>PNG, JPG, SVG, WebP</strong>. Otomatis tampil di sebelah kanan kop raport cetak.
                </p>
              </div>
            </div>
          </div>

          {/* Kaligrafi Bismillah PNG Upload (Tengah Kop Raport) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Kaligrafi Bismillah Raport (Format PNG)</h3>
                  <p className="text-[11px] text-slate-500">Ganti teks kaligrafi Bismillah bawaan di tengah kop raport cetak dengan file gambar kaligrafi berformat PNG transparan.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-1">
              {/* Bismillah Preview */}
              <div className="w-48 h-20 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {formData.bismillahImgUrl?.trim() ? (
                  <img
                    src={formData.bismillahImgUrl.trim()}
                    alt="Kaligrafi Bismillah PNG"
                    className="w-full h-full object-contain p-2"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <ImageIcon className="w-5 h-5 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Belum Ada Gambar Bismillah</span>
                  </div>
                )}
              </div>

              {/* Upload & Action Controls */}
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Upload Kaligrafi Bismillah (PNG)</span>
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleBismillahUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.bismillahImgUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveBismillah}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus Kaligrafi Bismillah</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Format yang didukung: <strong>PNG</strong> transparan. Tampil di tengah kop antara logo sekolah dan logo yayasan.
                </p>
              </div>
            </div>
          </div>

          {/* Raport Frame Upload (Bingkai Format PNG) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Square className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Bingkai Raport (Format PNG)</h3>
                  <p className="text-[11px] text-slate-500">Ganti bingkai garis bawaan dengan mengupload file bingkai/ornamen resmi sekolah berformat PNG transparan.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-1">
              {/* Frame Preview */}
              <div className="w-24 h-32 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs relative">
                {formData.raportFrameUrl?.trim() ? (
                  <img
                    src={formData.raportFrameUrl.trim()}
                    alt="Bingkai Raport PNG"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <Square className="w-6 h-6 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Tanpa Bingkai PNG</span>
                  </div>
                )}
              </div>

              {/* Upload & Action Controls */}
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Upload Bingkai Raport (PNG)</span>
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleRaportFrameUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.raportFrameUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveRaportFrame}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus Bingkai</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Wajib format: <strong>PNG</strong> (bagian tengah transparan agar teks raport tetap terbaca). Bingkai akan otomatis membingkai lembar raport berukuran Folio / F4.
                </p>
              </div>
            </div>
          </div>

          {/* Academic Year */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="font-bold text-slate-800 text-sm">Periode & Tahun Akademik Aktif</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tahun Ajaran</label>
                <input
                  type="text"
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  placeholder="2026/2027"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Semester Aktif</label>
                <select
                  value={formData.activeSemester}
                  onChange={(e) => setFormData({ ...formData, activeSemester: e.target.value as 'Ganjil' | 'Genap' })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                >
                  <option value="Ganjil">Semester Ganjil</option>
                  <option value="Genap">Semester Genap</option>
                </select>
              </div>
            </div>
          </div>

          {/* Standards & Targets */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Award className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="font-bold text-slate-800 text-sm">Standar Penilaian & Target KKM</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nilai KKM Minimal Kelulusan (Skala 100)</label>
                <input
                  type="number"
                  value={formData.minScoreKKM}
                  onChange={(e) => setFormData({ ...formData, minScoreKKM: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">Nilai di bawah ini akan ditandai sebagai Perlu Bimbingan.</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Minimal Hafalan per Tahun (Juz)</label>
                <input
                  type="number"
                  step="0.5"
                  value={formData.defaultTargetJuz}
                  onChange={(e) => setFormData({ ...formData, defaultTargetJuz: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">Standar target default bagi santri baru.</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#1E293B] hover:bg-slate-700 text-white font-semibold text-xs shadow-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#D4AF37]" />
              <span>Simpan Perubahan Pengaturan</span>
            </button>
          </div>
        </form>
      )}

      {/* MODAL: ADD / EDIT USER & PASSWORD */}
      {userModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="bg-[#1E293B] p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#D4AF37]" />
                <h3 className="font-bold text-sm">
                  {editingUser ? `Ubah Password & Akun: ${editingUser.name}` : 'Tambah Akun Pengguna Baru'}
                </h3>
              </div>
              <button
                onClick={() => setUserModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-5 space-y-4 text-xs">
              {userMsg && (
                <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded-lg font-medium">
                  {userMsg}
                </div>
              )}

              {/* Role Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Peran / Hak Akses</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setUserForm({ ...userForm, role: 'guru' })}
                    className={`py-2 px-3 rounded-lg font-bold border text-center transition cursor-pointer ${
                      userForm.role === 'guru'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    Guru Tahfizh
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserForm({ ...userForm, role: 'wali' })}
                    className={`py-2 px-3 rounded-lg font-bold border text-center transition cursor-pointer ${
                      userForm.role === 'wali'
                        ? 'bg-amber-50 border-amber-500 text-amber-800 ring-1 ring-amber-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    Siswa / Wali
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserForm({ ...userForm, role: 'admin' })}
                    className={`py-2 px-3 rounded-lg font-bold border text-center transition cursor-pointer ${
                      userForm.role === 'admin'
                        ? 'bg-slate-900 border-slate-900 text-[#D4AF37]'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    Admin
                  </button>
                </div>
              </div>

              {/* Quick Link from Existing Teacher/Student if creating */}
              {!editingUser && userForm.role === 'guru' && (
                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-1.5">
                  <label className="block font-bold text-emerald-900">Pilih dari Daftar Guru yang Ada (Opsional):</label>
                  <select
                    onChange={(e) => handleSelectTeacherForAccount(e.target.value)}
                    className="w-full p-2 bg-white border border-emerald-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    defaultValue=""
                  >
                    <option value="" disabled>-- Pilih guru untuk mengisi otomatis data --</option>
                    {allTeachers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} (NIP: {t.nip})</option>
                    ))}
                  </select>
                </div>
              )}

              {!editingUser && userForm.role === 'wali' && (
                <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-1.5">
                  <label className="block font-bold text-amber-900">Pilih dari Daftar Santri yang Ada (Opsional):</label>
                  <select
                    onChange={(e) => handleSelectStudentForAccount(e.target.value)}
                    className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    defaultValue=""
                  >
                    <option value="" disabled>-- Pilih santri untuk mengisi NIS dan data login --</option>
                    {allStudents.map(s => (
                      <option key={s.id} value={s.id}>{s.name} (NIS: {s.nis})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Lengkap Pengguna</label>
                <input
                  type="text"
                  required
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="Contoh: Ustadz M. Ridwan, S.Pd.I."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              {/* Username & Phone */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {userForm.role === 'wali' ? 'Username / NIS Login' : 'Username Login'}
                  </label>
                  <input
                    type="text"
                    required
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    placeholder={userForm.role === 'wali' ? 'Contoh: 2607001' : 'Contoh: ridwan'}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. WhatsApp</label>
                  <input
                    type="text"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    placeholder="081234567890"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Password Section */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-800">
                    Kata Sandi (Password) Akun
                  </label>
                  <button
                    type="button"
                    onClick={() => handleGenerateRandomPass(userForm.role)}
                    className="text-[11px] font-bold text-slate-600 hover:text-slate-900 underline decoration-slate-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                    Buat Sandi Acak
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder="Masukkan kata sandi baru"
                    className="w-full pl-3 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    title={showPass ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500">
                  * Sandi ini digunakan oleh pengguna untuk login ke sistem Tahfizh SMPIA 21.
                </p>
              </div>

              {/* Modal Buttons */}
              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const text = `*AKUN LOGIN TAHFIZH SMPI AL AZHAR 21*\nNama: ${userForm.name}\nUsername / NIS: ${userForm.username}\nKata Sandi: ${userForm.password}\nLink Website: ${window.location.origin}`;
                    navigator.clipboard.writeText(text);
                    alert('Format pesan WhatsApp login berhasil disalin!');
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Salin format WA</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setUserModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#1E293B] hover:bg-slate-800 text-white rounded-lg font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Simpan Akun
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Backup & Danger Zone */}
      {userRole === 'admin' && activeTab === 'general' && (
        <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-700" />
            Cadangan Data & Reset Sistem
          </h4>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900">Backup Seluruh Database</p>
              <p className="text-slate-500 text-[11px]">Unduh file JSON berisi semua data siswa, guru, setoran, dan rekap.</p>
            </div>
            <button
              type="button"
              onClick={handleExportBackup}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4 text-[#D4AF37]" />
              <span>Unduh Backup JSON</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-red-700">Reset ke Data Awal (Demo Reset)</p>
              <p className="text-slate-500 text-[11px]">Kembalikan semua tabel ke kondisi data awal simulasi.</p>
            </div>
            <button
              type="button"
              onClick={handleResetData}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Data Aplikasi</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
