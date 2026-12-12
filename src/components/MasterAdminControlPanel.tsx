import React, { useState, useRef } from 'react';
import { 
  Crown, 
  Shield, 
  KeyRound, 
  Image as ImageIcon, 
  Upload, 
  Check, 
  RotateCcw, 
  School, 
  AlertTriangle, 
  Eye, 
  EyeOff, 
  Sparkles,
  Lock,
  Unlock,
  Trash2,
  ExternalLink,
  Layers,
  Settings,
  Search,
  SlidersHorizontal,
  CalendarDays,
  Megaphone,
  FileSpreadsheet,
  RefreshCw,
  Link2,
  Globe
} from 'lucide-react';
import { SchoolBranding, GoogleSheetsConfig } from '../types';
import defaultCampusBannerImg from '../assets/images/tinta_campus_banner_1790132028839.jpg';
import { parseGoogleDriveOrSheetUrl } from '../utils/googleSheetsSync';
import { compressAndResizeImage } from '../utils/imageCompressor';

interface MasterAdminControlPanelProps {
  isMasterAdmin: boolean;
  branding: SchoolBranding;
  onUpdateBranding: (newBranding: SchoolBranding) => void;
  adminPassword: string;
  masterPassword: string;
  onUpdateAdminPassword: (newPass: string) => void;
  onUpdateMasterPassword: (newPass: string) => void;
  onResetAllData: () => void;
  onElevateToMaster: (passwordAttempt: string) => boolean;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onOpenManageUnits?: () => void;
  googleSheetsConfig: GoogleSheetsConfig;
  onUpdateGoogleSheetsConfig: (newConfig: GoogleSheetsConfig) => void;
  onSyncAllGoogleSheets: () => Promise<void>;
  onSyncSingleGoogleSheet?: (categoryKey: keyof GoogleSheetsConfig) => Promise<void>;
  isSyncingSheets?: boolean;
}

export const MasterAdminControlPanel: React.FC<MasterAdminControlPanelProps> = ({
  isMasterAdmin,
  branding,
  onUpdateBranding,
  adminPassword,
  masterPassword,
  onUpdateAdminPassword,
  onUpdateMasterPassword,
  onResetAllData,
  onElevateToMaster,
  onShowToast,
  onOpenManageUnits,
  googleSheetsConfig,
  onUpdateGoogleSheetsConfig,
  onSyncAllGoogleSheets,
  onSyncSingleGoogleSheet,
  isSyncingSheets = false
}) => {
  // Gate authentication state (when regular admin accesses tab)
  const [unlockPassword, setUnlockPassword] = useState('');
  const [showUnlockPass, setShowUnlockPass] = useState(false);

  // Branding form state
  const [schoolName, setSchoolName] = useState(branding.schoolName || 'Sekolah Tinta');
  const [badgeText, setBadgeText] = useState(branding.badgeText || 'BDAH003');
  const [categoryBadge, setCategoryBadge] = useState(branding.categoryBadge || 'SISTEM KOKURIKULUM');
  const [tagline, setTagline] = useState(branding.tagline || 'Aktiviti Hari Ini, Pemimpin Masa Depan —');
  const [motto, setMotto] = useState(branding.motto || 'Kokurikulum Membina Karakter, Melahirkan Generasi Hebat');
  const [subtitle, setSubtitle] = useState(
    branding.subtitle || 'Sistem Pengurusan Kokurikulum & Takwim Bersepadu'
  );
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl || '');
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  // Hero Banner Image state
  const [bannerImageUrl, setBannerImageUrl] = useState(branding.bannerImageUrl || '');
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  // Quick Search & Active Term Widget configuration state
  const [quickSearchPlaceholder, setQuickSearchPlaceholder] = useState(
    branding.quickSearchPlaceholder || 'Cari aktiviti, unit, guru atau laporan...'
  );
  const [quickWidgetTitle, setQuickWidgetTitle] = useState(
    branding.quickWidgetTitle || 'PENGGAL 3 (AKTIF)'
  );
  const [quickWidgetUnit, setQuickWidgetUnit] = useState(
    branding.quickWidgetUnit || 'Kelab & Persatuan'
  );
  const [quickWidgetStatus, setQuickWidgetStatus] = useState(
    branding.quickWidgetStatus || 'Sedang Berlangsung'
  );

  // Mesej / Hebahan Terkini dari Pentadbir kepada Guru
  const [adminAnnouncement, setAdminAnnouncement] = useState(
    branding.adminAnnouncement || 'Peringatan Pentadbir: Sila pastikan kehadiran murid bagi Minggu 3 (Sesi Penggal 3) diambil dan disahkan selewat-lewatnya jam 4:30 petang hari ini. Sebarang ketidakhadiran bersebab hendaklah dicatatkan.'
  );
  const [adminAnnouncementDate, setAdminAnnouncementDate] = useState(
    branding.adminAnnouncementDate || '24 September 2026'
  );

  // Passwords form state
  const [newAdminPass, setNewAdminPass] = useState('');
  const [showNewAdminPass, setShowNewAdminPass] = useState(false);

  const [newMasterPass, setNewMasterPass] = useState('');
  const [confirmMasterPass, setConfirmMasterPass] = useState('');
  const [showNewMasterPass, setShowNewMasterPass] = useState(false);

  // Google Sheets & Drive Live Cloud Sync Form State
  const [clubsUrl, setClubsUrl] = useState(googleSheetsConfig.clubsUrl || '');
  const [uniformUrl, setUniformUrl] = useState(googleSheetsConfig.uniformUrl || '');
  const [sportsUrl, setSportsUrl] = useState(googleSheetsConfig.sportsUrl || '');
  const [teachersUrl, setTeachersUrl] = useState(googleSheetsConfig.teachersUrl || '');
  const [scheduleUrl, setScheduleUrl] = useState(googleSheetsConfig.scheduleUrl || '');
  const [dutyLivingSkillUrl, setDutyLivingSkillUrl] = useState(googleSheetsConfig.dutyLivingSkillUrl || '');
  const [autoSyncOnLoad, setAutoSyncOnLoad] = useState(googleSheetsConfig.autoSyncOnLoad || false);
  const [autoSyncEvery24Hours, setAutoSyncEvery24Hours] = useState(googleSheetsConfig.autoSyncEvery24Hours !== false);

  const handleSaveGoogleSheetsConfig = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated: GoogleSheetsConfig = {
      clubsUrl: clubsUrl.trim(),
      uniformUrl: uniformUrl.trim(),
      sportsUrl: sportsUrl.trim(),
      teachersUrl: teachersUrl.trim(),
      scheduleUrl: scheduleUrl.trim(),
      dutyLivingSkillUrl: dutyLivingSkillUrl.trim(),
      autoSyncOnLoad,
      autoSyncEvery24Hours,
      syncIntervalHours: 24,
      lastSyncedAt: googleSheetsConfig.lastSyncedAt,
      lastSyncedTimestamp: googleSheetsConfig.lastSyncedTimestamp
    };
    onUpdateGoogleSheetsConfig(updated);
    onShowToast('Pautan Google Sheets & tetapan segerak 24 jam berjaya disimpan!', 'success');
  };

  const handleSaveAndSync = async () => {
    handleSaveGoogleSheetsConfig();
    await onSyncAllGoogleSheets();
  };

  // Loading states for image compression
  const [isProcessingLogo, setIsProcessingLogo] = useState(false);
  const [isProcessingBanner, setIsProcessingBanner] = useState(false);

  // Handle image upload from computer (Base64 with auto-compression for large PNG/JPG)
  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onShowToast('Sila pilih fail gambar (PNG, JPG, SVG, WebP).', 'error');
      return;
    }

    try {
      setIsProcessingLogo(true);
      onShowToast('Sedang memproses & mengoptimumkan fail gambar logo...', 'info');

      // Auto compress & resize to max 600px maintaining full transparency
      const base64 = await compressAndResizeImage(file, {
        maxDimension: 600,
        quality: 0.9,
        outputFormat: file.type === 'image/png' ? 'image/png' : 'image/webp'
      });

      setLogoUrl(base64);
      onShowToast('Gambar logo berjaya dioptimumkan & dimuat naik! Sila klik Simpan.', 'success');
    } catch (err: any) {
      console.error('Logo upload error:', err);
      onShowToast(`Gagal memproses gambar: ${err?.message || 'Ralat fail'}`, 'error');
    } finally {
      setIsProcessingLogo(false);
      e.target.value = '';
    }
  };

  // Handle Hero Banner image upload from computer (Base64 with auto-compression)
  const handleBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onShowToast('Sila pilih fail gambar (PNG, JPG, SVG, WebP).', 'error');
      return;
    }

    try {
      setIsProcessingBanner(true);
      onShowToast('Sedang memproses & mengoptimumkan foto banner...', 'info');

      // Auto compress & resize wide landscape banner to max 1920px
      const base64 = await compressAndResizeImage(file, {
        maxDimension: 1920,
        quality: 0.85,
        outputFormat: 'image/jpeg'
      });

      setBannerImageUrl(base64);
      onShowToast('Gambar latar banner berjaya dioptimumkan & dimuat naik! Sila klik Simpan.', 'success');
    } catch (err: any) {
      console.error('Banner upload error:', err);
      onShowToast(`Gagal memproses gambar banner: ${err?.message || 'Ralat fail'}`, 'error');
    } finally {
      setIsProcessingBanner(false);
      e.target.value = '';
    }
  };

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: SchoolBranding = {
      schoolName: schoolName.trim() || 'Sekolah Tinta',
      badgeText: badgeText.trim() || 'BDAH003',
      categoryBadge: categoryBadge.trim() || 'SISTEM KOKURIKULUM',
      tagline: tagline.trim() || 'Aktiviti Hari Ini, Pemimpin Masa Depan —',
      motto: motto.trim() || 'Kokurikulum Membina Karakter, Melahirkan Generasi Hebat',
      subtitle: subtitle.trim() || 'Sistem Pengurusan Kokurikulum & Takwim Bersepadu',
      logoUrl: logoUrl.trim(),
      bannerImageUrl: bannerImageUrl.trim(),
      quickSearchPlaceholder: quickSearchPlaceholder.trim(),
      quickWidgetTitle: quickWidgetTitle.trim(),
      quickWidgetUnit: quickWidgetUnit.trim(),
      quickWidgetStatus: quickWidgetStatus.trim(),
      adminAnnouncement: adminAnnouncement.trim(),
      adminAnnouncementDate: adminAnnouncementDate.trim()
    };
    onUpdateBranding(updated);
    onShowToast('Identiti, banner dan mesej pentadbir berjaya dikemaskini!', 'success');
  };

  const handleResetToDefaultLogo = () => {
    setLogoUrl('');
    const updated: SchoolBranding = {
      ...branding,
      logoUrl: ''
    };
    onUpdateBranding(updated);
    onShowToast('Logo telah dikembalikan ke lencana asal.', 'info');
  };

  const handleResetToDefaultBanner = () => {
    setBannerImageUrl('');
    const updated: SchoolBranding = {
      ...branding,
      bannerImageUrl: ''
    };
    onUpdateBranding(updated);
    onShowToast('Gambar banner atas dikembalikan ke foto asal kampus.', 'info');
  };

  const handleSaveAdminPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminPass.trim()) {
      onShowToast('Kata laluan admin tidak boleh kosong.', 'error');
      return;
    }
    if (newAdminPass.trim().length < 4) {
      onShowToast('Kata laluan admin mestilah sekurang-kurangnya 4 aksara.', 'error');
      return;
    }
    onUpdateAdminPassword(newAdminPass.trim());
    setNewAdminPass('');
    onShowToast('Kata laluan Admin Biasa berjaya dikemaskini!', 'success');
  };

  const handleSaveMasterPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMasterPass.trim()) {
      onShowToast('Kata laluan Master Admin tidak boleh kosong.', 'error');
      return;
    }
    if (newMasterPass.trim().length < 4) {
      onShowToast('Kata laluan Master Admin mestilah sekurang-kurangnya 4 aksara.', 'error');
      return;
    }
    if (newMasterPass.trim() !== confirmMasterPass.trim()) {
      onShowToast('Pengesahan kata laluan Master Admin tidak sepadan!', 'error');
      return;
    }
    onUpdateMasterPassword(newMasterPass.trim());
    setNewMasterPass('');
    setConfirmMasterPass('');
    onShowToast('Kata laluan Master Admin berjaya dikemaskini!', 'success');
  };

  const handleElevateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const success = onElevateToMaster(unlockPassword.trim());
    if (success) {
      setUnlockPassword('');
      onShowToast('Pengesahan Master Admin berjaya! Anda kini mempunyai kawalan penuh.', 'success');
    } else {
      onShowToast('Kata laluan Master Admin salah!', 'error');
    }
  };

  // IF NOT MASTER ADMIN: Show Gatekeeper Lock Card
  if (!isMasterAdmin) {
    return (
      <div className="bg-white rounded-3xl border border-amber-200 shadow-sm p-6 sm:p-10 max-w-xl mx-auto my-6 text-center animate-in fade-in duration-200">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200 shadow-inner">
          <Crown className="w-8 h-8" />
        </div>
        
        <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
          Kawasan Terhad: Kawalan Master Admin
        </h3>
        
        <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          Bahagian ini dikhaskan untuk <strong>Master Admin</strong> sahaja. Anda memerlukan kata laluan Master Admin untuk mengubah logo, tajuk sekolah, subtitle, kata laluan pentadbir, dan melakukan tetapan semula data.
        </p>

        <form onSubmit={handleElevateSubmit} className="mt-6 space-y-4 max-w-sm mx-auto text-left">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span>Masukkan Kata Laluan Master Admin</span>
            </label>
            <div className="relative">
              <input
                type={showUnlockPass ? 'text' : 'password'}
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Kata laluan Master Admin..."
                required
                className="w-full p-2.5 pr-10 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 text-xs sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowUnlockPass(!showUnlockPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showUnlockPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-400" />
              <span>Akses kawalan tertinggi sistem kokurikulum sekolah.</span>
            </p>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs sm:text-sm transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Unlock className="w-4 h-4" />
            <span>Sahkan & Buka Kawalan Master Admin</span>
          </button>
        </form>
      </div>
    );
  }

  // IF MASTER ADMIN: Show Full Master Suite
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 p-6 rounded-3xl shadow-sm border border-amber-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 bg-slate-950 rounded-2xl flex items-center justify-center text-amber-400 shadow-md shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-950 uppercase">
                Panel Kawalan Master Admin
              </h2>
              <span className="bg-slate-950 text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                Akses Penuh Tertinggi
              </span>
            </div>
            <p className="text-xs text-slate-900 font-medium mt-0.5">
              Kawal identiti penjenamaan sekolah, tukar kata laluan admin, dan kawal fungsi sensitif seperti tetapan semula pangkalan data.
            </p>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xs px-4 py-2 rounded-2xl border border-amber-300/80 text-xs font-bold text-slate-900 shadow-2xs self-stretch md:self-auto flex items-center justify-between md:justify-start gap-2">
          <span>Status Sesi:</span>
          <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-lg flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Master Admin Sah
          </span>
        </div>
      </div>

      {/* SECTION 1: Identiti & Penjenamaan Sekolah (Logo, Tajuk & Subtitle) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <School className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm sm:text-base">Identiti & Penjenamaan Sekolah</h3>
          </div>
          <span className="text-[11px] text-slate-400">Dipaparkan pada Header, Tab Browser (Favicon & Tajuk), dan Laporan</span>
        </div>

        <div className="p-6 space-y-6">
          {/* Dual Live Preview Matching User's Screenshot References */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Pratonton Langsung Penjenamaan (Live Previews)
              </label>
              <span className="text-[11px] text-slate-500 font-medium">
                Kemas kini automatik mengikut nilai borang di bawah
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Preview 1: Banner Hero Dashboard (Image 1) */}
              <div className="lg:col-span-8 bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] rounded-2xl p-5 sm:p-6 text-white border border-slate-700 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[175px]">
                {/* Background Campus Photo with smooth gradient */}
                <div className="absolute inset-y-0 right-0 w-3/5 pointer-events-none select-none">
                  <img
                    src={bannerImageUrl || defaultCampusBannerImg}
                    alt="Latar Banner"
                    className="w-full h-full object-cover object-center opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#1E3A8A]/90 to-transparent" />
                </div>

                <div className="relative z-10 space-y-2 max-w-sm sm:max-w-md">
                  <div className="text-[11px] font-black uppercase tracking-widest text-blue-200/90 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-pulse"></span>
                    <span>{categoryBadge || 'SISTEM KOKURIKULUM'}</span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight uppercase">
                    {schoolName || 'SEKOLAH TINTA'} <span className="text-[#FACC15] font-extrabold">2026</span>
                  </h1>

                  <p className="text-xs font-medium text-blue-100/90 tracking-wide">
                    {tagline || 'Aktiviti Hari Ini, Pemimpin Masa Depan —'}
                  </p>
                </div>

                <div className="relative z-10 pt-3 border-t border-white/10 mt-3">
                  <p className="text-xs font-semibold italic text-blue-100/95 tracking-wide flex items-center gap-1.5">
                    <span className="text-[#FACC15] text-base font-serif">“</span>
                    <span>{motto || 'Kokurikulum Membina Karakter, Melahirkan Generasi Hebat'}</span>
                    <span className="text-[#FACC15] text-base font-serif">”</span>
                  </p>
                </div>
                <div className="absolute top-2 right-3 text-[10px] uppercase font-bold tracking-wider text-slate-300 bg-slate-900/80 px-2 py-0.5 rounded backdrop-blur-xs">
                  Gambar 1: Hero Banner & Foto Kampus
                </div>
              </div>

              {/* Preview 2: Sidebar Branding Header (Image 2) */}
              <div className="lg:col-span-4 bg-[#0B1528] rounded-2xl p-5 text-white border border-slate-800 shadow-md flex flex-col justify-between min-h-[175px] relative">
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-3">
                    Gambar 2: Sidebar Header
                  </div>
                  <div className="flex items-center space-x-3 bg-[#0f1d38] p-3 rounded-xl border border-slate-700/60">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo"
                        className="w-10 h-10 rounded-full object-contain p-0.5 bg-white shadow-xs shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-black text-xs text-[#0B1528] shadow-xs shrink-0 p-1 border-2 border-white">
                        <span className="font-serif italic font-extrabold tracking-tighter text-[13px] text-blue-950">
                          {schoolName ? schoolName.slice(0, 5).toLowerCase() : 'tinta'}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="font-black text-sm text-white tracking-wide uppercase leading-tight line-clamp-2">
                        {schoolName || 'SEKOLAH TINTA'}
                      </h4>
                      <p className="text-[11px] text-blue-300 font-bold uppercase tracking-widest leading-none mt-0.5 truncate">
                        {badgeText || 'BDAH003'}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 mt-2">
                  Paparan tajuk diperluaskan tanpa potongan teks janggal.
                </p>
              </div>
            </div>

            {/* Preview 3: Mesej Pentadbir Preview */}
            <div className="p-4 bg-slate-900 text-white border border-slate-800 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5 text-amber-400">
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Pratonton Mesej Pentadbir (Terpapar pada Banner Guru)</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{adminAnnouncementDate || '24 September 2026'}</span>
              </div>
              <p className="text-xs text-blue-100 bg-white/10 p-3 rounded-xl border border-white/10 italic">
                "{adminAnnouncement || 'Peringatan Pentadbir: Sila pastikan kehadiran murid bagi Minggu 3 (Sesi Penggal 3) diambil dan disahkan selewat-lewatnya jam 4:30 petang hari ini. Sebarang ketidakhadiran bersebab hendaklah dicatatkan.'}"
              </p>
            </div>

            {/* Browser Tab indicator */}
            <div className="p-2.5 bg-blue-50/80 border border-blue-200 rounded-xl flex items-center gap-2 text-xs text-blue-900">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                <strong>Tab Browser:</strong> Tajuk tab browser akan automatik bertukar kepada <em>"{schoolName || 'Sekolah Tinta'} - Sistem Pengurusan Kokurikulum"</em> dan ikon favicon menggunakan logo yang dimuat naik.
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveBranding} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Tajuk Utama Sekolah */}
              <div className="md:col-span-8">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Utama Sekolah (Hero Banner & Sidebar)
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Contoh: Sekolah Tinta"
                  required
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs sm:text-sm font-semibold"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Dipaparkan dalam huruf besar pada banner utama dan header sidebar.
                </p>
              </div>

              {/* Kod Sekolah / Lencana Sidebar */}
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kod Sekolah / Lencana Sidebar (Gambar 2)
                </label>
                <input
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="Contoh: BDAH003"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs sm:text-sm font-semibold"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Kod sekolah atau lokasi di bawah nama sekolah pada sidebar (contoh: BDAH003).
                </p>
              </div>

              {/* Lencana Kategori Hero Atas */}
              <div className="md:col-span-6">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tag Kategori Hero Atas (Gambar 1)
                </label>
                <input
                  type="text"
                  value={categoryBadge}
                  onChange={(e) => setCategoryBadge(e.target.value)}
                  placeholder="Contoh: SISTEM KOKURIKULUM"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs sm:text-sm font-medium"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Label bersebelahan titik kuning bercahaya di bahagian atas banner hero.
                </p>
              </div>

              {/* Sub-Tajuk / Tagline Hero */}
              <div className="md:col-span-6">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sub-Tajuk / Tagline Hero Banner (Gambar 1)
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Contoh: Aktiviti Hari Ini, Pemimpin Masa Depan —"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs sm:text-sm font-medium"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Teks penerangan ringkas di bawah tajuk sekolah pada banner utama.
                </p>
              </div>

              {/* Motto / Slogan Petikan Hero */}
              <div className="md:col-span-12">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Motto / Slogan Petikan Hero Banner (Gambar 1)
                </label>
                <input
                  type="text"
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  placeholder="Contoh: Kokurikulum Membina Karakter, Melahirkan Generasi Hebat"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs sm:text-sm font-medium"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Dipaparkan secara berhuruf condong (italic) di antara tanda petikan “ ... ” pada banner hero.
                </p>
              </div>

              {/* Subtitle Rasmi Sistem */}
              <div className="md:col-span-12">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keterangan / Sub-Tajuk Sistem Rasmi
                </label>
                <textarea
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Contoh: Sistem Pengurusan Kokurikulum & Takwim Bersepadu Sekolah Rendah & Menengah"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs sm:text-sm resize-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Digunakan pada kepala surat cetakan, laporan kokurikulum, dan sijil.
                </p>
              </div>

              {/* Logo Management */}
              <div className="md:col-span-12 space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Logo Sekolah (Gambar 2 & Favicon Browser)
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* File Upload Button */}
                  <div className="p-4 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-2 transition">
                    <input
                      type="file"
                      ref={logoFileInputRef}
                      onChange={handleLogoFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      {isProcessingLogo ? (
                        <RefreshCw className="w-5 h-5 animate-spin text-indigo-600" />
                      ) : (
                        <Upload className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <button
                        type="button"
                        disabled={isProcessingLogo}
                        onClick={() => logoFileInputRef.current?.click()}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer underline disabled:opacity-50"
                      >
                        {isProcessingLogo ? 'Sedang Memproses Gambar...' : 'Muat Naik Fail Gambar Logo'}
                      </button>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        PNG, JPG, SVG atau WebP <span className="text-emerald-600 font-semibold">(Sebarang saiz fail — dimampatkan secara automatik)</span>
                      </p>
                    </div>
                  </div>

                  {/* URL Input */}
                  <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/50 flex flex-col justify-between space-y-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Atau Masukkan Pautan URL Logo:
                      </label>
                      <input
                        type="url"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="https://contoh.com/logo.png"
                        className="w-full p-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs bg-white"
                      />
                    </div>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={handleResetToDefaultLogo}
                        className="text-[11px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 self-start cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Padam Logo & Guna Emblem Asal</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION: Hero Banner Image Upload (Foto Kampus Atas) */}
              <div className="md:col-span-12 space-y-3 pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Gambar Latar Banner Atas (Foto Kampus / Bangunan Sekolah)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Foto ini dipaparkan di sebelah kanan banner hero utama bersama efek gradien biru gelap.
                    </p>
                  </div>
                  {bannerImageUrl && (
                    <button
                      type="button"
                      onClick={handleResetToDefaultBanner}
                      className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Kembalikan Foto Asal Kampus</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* File Upload Button */}
                  <div className="p-4 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-2 transition">
                    <input
                      type="file"
                      ref={bannerFileInputRef}
                      onChange={handleBannerFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      {isProcessingBanner ? (
                        <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
                      ) : (
                        <ImageIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <button
                        type="button"
                        disabled={isProcessingBanner}
                        onClick={() => bannerFileInputRef.current?.click()}
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer underline disabled:opacity-50"
                      >
                        {isProcessingBanner ? 'Sedang Memproses Foto...' : 'Muat Naik Fail Gambar Banner Baru'}
                      </button>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        PNG, JPG, WebP <span className="text-emerald-600 font-semibold">(Sebarang saiz fail — dimampatkan secara automatik)</span>
                      </p>
                    </div>
                  </div>

                  {/* URL Input */}
                  <div className="p-4 border border-slate-200 rounded-2xl bg-slate-50/50 flex flex-col justify-between space-y-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Atau Masukkan Pautan URL Gambar Banner:
                      </label>
                      <input
                        type="url"
                        value={bannerImageUrl}
                        onChange={(e) => setBannerImageUrl(e.target.value)}
                        placeholder="https://contoh.com/gambar-kampus.jpg"
                        className="w-full p-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs bg-white"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Jika dikosongkan, foto asal kampus Sekolah Tinta akan digunakan secara lalai.
                    </p>
                  </div>
                </div>
              </div>

              {/* SECTION: Mesej & Arahan Pentadbir Kokurikulum (Terpapar di Banner Guru) */}
              <div className="md:col-span-12 space-y-3 pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 flex items-center gap-2">
                      <Megaphone className="w-4 h-4 text-amber-500" />
                      <span>Mesej & Hebahan Terkini Dari Pentadbir (Dipaparkan kepada Guru)</span>
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Mesej atau arahan ini akan dipaparkan secara langsung di bawah nama guru pada banner utama apabila guru log masuk.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-8">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Kandungan Mesej Pentadbir (Latest Announcement):
                    </label>
                    <textarea
                      rows={3}
                      value={adminAnnouncement}
                      onChange={(e) => setAdminAnnouncement(e.target.value)}
                      placeholder="Contoh: Peringatan Pentadbir: Sila pastikan kehadiran murid bagi Minggu 3 diambil dan disahkan selewat-lewatnya jam 4:30 petang hari ini."
                      className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs bg-white resize-none"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Tarikh / Status Hebahan:
                    </label>
                    <input
                      type="text"
                      value={adminAnnouncementDate}
                      onChange={(e) => setAdminAnnouncementDate(e.target.value)}
                      placeholder="Contoh: 24 September 2026"
                      className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs bg-white"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Dipaparkan sebagai cap masa rasmi hebahan pentadbiran.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition cursor-pointer flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Penjenamaan Sekolah</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* SECTION: Kawalan Dropdown Unit Kokurikulum (Scroll Down) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm sm:text-base">Pengurusan Senarai Dropdown Unit Kokurikulum</h3>
          </div>
          <span className="text-[11px] text-amber-400 font-bold">Kawalan Pentadbir</span>
        </div>

        <div className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <div className="space-y-1">
              <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                Pilihan Dropdown Pendaftaran Guru & Murid
              </h4>
              <p className="text-xs text-slate-600 max-w-xl">
                Secara lalai, pilihan unit beruniform, sukan, dan kelab dikosongkan. Master Admin atau Admin bertanggungjawab memasukkan senarai unit rasmi sekolah sebelum guru atau murid memilihnya.
              </p>
            </div>
            {onOpenManageUnits && (
              <button
                type="button"
                onClick={onOpenManageUnits}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Settings className="w-4 h-4" />
                <span>Urus & Masukkan Unit (Dropdown)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: Penyegerakan Google Sheets & Drive (Live Cloud Sync) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm sm:text-base">Penyegerakan Google Sheets & Drive (Live Cloud Sync)</h3>
          </div>
          <span className="text-[11px] text-emerald-400 font-bold bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800 flex items-center gap-1 self-start sm:self-auto">
            <Globe className="w-3 h-3" />
            <span>Sambungan Langsung Google Cloud</span>
          </span>
        </div>

        <div className="p-6 space-y-6">
          {/* Guide Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-xs text-slate-700 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-black text-sm">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Kemaskini Automatik Tanpa Perlu Masuk Manual</span>
            </div>
            <p className="leading-relaxed">
              Anda boleh memasukkan pautan Google Sheets atau Google Drive untuk setiap kategori di bawah. Sebarang penambahan murid, pertukaran guru, jadual perjumpaan, atau tugasan <strong>Duty Living Skills</strong> dalam Google Sheets akan disegerakkan terus ke dalam sistem ini secara automatik atau dengan 1 klik!
            </p>
            <div className="pt-2 border-t border-emerald-200/80 flex flex-wrap items-center gap-4 text-[11px] text-emerald-800 font-medium">
              <span className="font-bold">💡 Cara Perkongsian di Google Drive:</span>
              <span>1. Tekan butang <strong>&quot;Share&quot;</strong> di Google Sheets.</span>
              <span>2. Tukar capaian kepada <strong>&quot;Anyone with the link can view&quot;</strong> (Sesiapa mempunyai pautan boleh melihat).</span>
              <span>3. Salin pautan dan tampal ke ruangan di bawah.</span>
            </div>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSaveGoogleSheetsConfig(); }} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Kelab & Persatuan */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    <span>1. Kelab & Persatuan</span>
                  </label>
                  {clubsUrl && parseGoogleDriveOrSheetUrl(clubsUrl).isValid && (
                    <a
                      href={parseGoogleDriveOrSheetUrl(clubsUrl).editUrl || clubsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-0.5"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Fail Google Sheets mengandungi senarai ahli (cth: tab KELAB MEDIA, USAHAWAN MUDA, dsb.)
                </p>
                <div className="relative">
                  <input
                    type="url"
                    value={clubsUrl}
                    onChange={(e) => setClubsUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              {/* 2. Unit Beruniform (Kokurikulum) */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>2. Kokurikulum (Unit Beruniform)</span>
                  </label>
                  {uniformUrl && parseGoogleDriveOrSheetUrl(uniformUrl).isValid && (
                    <a
                      href={parseGoogleDriveOrSheetUrl(uniformUrl).editUrl || uniformUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-0.5"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Fail Google Sheets murid bagi Pengakap, BSMM, Kadet Remaja Sekolah, dsb.
                </p>
                <div className="relative">
                  <input
                    type="url"
                    value={uniformUrl}
                    onChange={(e) => setUniformUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              {/* 3. Sukan & Permainan */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span>3. Sukan & Permainan</span>
                  </label>
                  {sportsUrl && parseGoogleDriveOrSheetUrl(sportsUrl).isValid && (
                    <a
                      href={parseGoogleDriveOrSheetUrl(sportsUrl).editUrl || sportsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-0.5"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Fail Google Sheets murid bagi Bola Sepak, Badminton, Pickleball, Memanah, dsb.
                </p>
                <div className="relative">
                  <input
                    type="url"
                    value={sportsUrl}
                    onChange={(e) => setSportsUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              {/* 4. Senarai Guru Penasihat */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    <span>4. Senarai Nama Guru Penasihat</span>
                  </label>
                  {teachersUrl && parseGoogleDriveOrSheetUrl(teachersUrl).isValid && (
                    <a
                      href={parseGoogleDriveOrSheetUrl(teachersUrl).editUrl || teachersUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-0.5"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Google Sheets mengandungi lajur: ID Guru, Nama, Kelab, Koko, Sukan, Jawatan.
                </p>
                <div className="relative">
                  <input
                    type="url"
                    value={teachersUrl}
                    onChange={(e) => setTeachersUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              {/* 5. Jadual & Tempat Perjumpaan */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                    <span>5. Jadual dan Tempat Perjumpaan</span>
                  </label>
                  {scheduleUrl && parseGoogleDriveOrSheetUrl(scheduleUrl).isValid && (
                    <a
                      href={parseGoogleDriveOrSheetUrl(scheduleUrl).editUrl || scheduleUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-0.5"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Google Sheets mengandungi tarikh perjumpaan mingguan, masa dan lokasi perjumpaan unit.
                </p>
                <div className="relative">
                  <input
                    type="url"
                    value={scheduleUrl}
                    onChange={(e) => setScheduleUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              {/* 6. Duty Living Skill */}
              <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                    <span>6. Duty Living Skill</span>
                  </label>
                  {dutyLivingSkillUrl && parseGoogleDriveOrSheetUrl(dutyLivingSkillUrl).isValid && (
                    <a
                      href={parseGoogleDriveOrSheetUrl(dutyLivingSkillUrl).editUrl || dutyLivingSkillUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-emerald-700 hover:underline flex items-center gap-0.5"
                    >
                      <span>Buka Sheet</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-emerald-800">
                  Google Sheets jadual Duty Living Skills (Tarikh, Masa, Kelas, Guru Bertugas, Aktiviti, Objektif, Bahan, Pengganti).
                </p>
                <div className="relative">
                  <input
                    type="url"
                    value={dutyLivingSkillUrl}
                    onChange={(e) => setDutyLivingSkillUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full p-2.5 rounded-xl border border-emerald-300 text-xs focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Options & Action Buttons */}
            <div className="p-4 rounded-2xl bg-slate-100 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSyncEvery24Hours}
                    onChange={(e) => setAutoSyncEvery24Hours(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                  />
                  <div>
                    <span className="text-xs font-black text-slate-800 block">
                      Segerak Automatik Setiap 24 Jam (Disyorkan)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Sistem akan menyemak dan mengemaskini data daripada Google Sheets secara automatik setiap 24 jam.
                    </span>
                  </div>
                </label>

                {googleSheetsConfig.lastSyncedAt && (
                  <span className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl font-mono font-bold shrink-0 self-start sm:self-auto">
                    Terakhir disegerak: {googleSheetsConfig.lastSyncedAt}
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200/80">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSyncOnLoad}
                    onChange={(e) => setAutoSyncOnLoad(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <span className="text-xs font-bold text-slate-700">
                    Segerak juga setiap kali laman web dibuka semula
                  </span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleSaveGoogleSheetsConfig()}
                className="px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Simpan Pautan Sahaja</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAndSync}
                disabled={isSyncingSheets}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs transition shadow-md flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncingSheets ? 'animate-spin' : ''}`} />
                <span>{isSyncingSheets ? 'Sedang Menyegerak Data...' : '⚡ Simpan & Segerak Semua Data Sekarang'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* SECTION 3: Pengurusan Kata Laluan Sistem (Admin & Master Admin) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm sm:text-base">Pengurusan Kata Laluan Pentadbir</h3>
          </div>
          <span className="text-[11px] text-slate-400">Kawalan Akses Berperingkat</span>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Box 1: Kata Laluan Admin Biasa */}
          <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900">Kata Laluan Admin Biasa</h4>
                    <span className="text-[10px] text-indigo-600 font-semibold">Akses Operasi & Excel</span>
                  </div>
                </div>
                <span className="text-[10px] bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full border border-slate-200 flex items-center gap-1 font-semibold">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Kata Laluan Aktif</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Kata laluan ini digunakan oleh guru penyelaras/pentadbir operasi untuk menambah murid, guru, jadual dan muat naik fail Excel.
              </p>
            </div>

            <form onSubmit={handleSaveAdminPassword} className="space-y-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Kata Laluan Admin Baru
                </label>
                <div className="relative">
                  <input
                    type={showNewAdminPass ? 'text' : 'password'}
                    value={newAdminPass}
                    onChange={(e) => setNewAdminPass(e.target.value)}
                    placeholder="Masukkan kata laluan baru..."
                    required
                    className="w-full p-2.5 pr-10 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewAdminPass(!showNewAdminPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Kata Laluan Admin</span>
              </button>
            </form>
          </div>

          {/* Box 2: Kata Laluan Master Admin */}
          <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50/40 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                    <Crown className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900">Kata Laluan Master Admin</h4>
                    <span className="text-[10px] text-amber-800 font-semibold">Akses Kawalan Tertinggi</span>
                  </div>
                </div>
                <span className="text-[10px] bg-amber-100/80 text-amber-950 px-2.5 py-1 rounded-full border border-amber-300 flex items-center gap-1 font-bold">
                  <Shield className="w-3 h-3 text-amber-700" />
                  <span>Kawalan Tertinggi Aktif</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Kata laluan ini memegang hak pentadbiran tertinggi untuk mengawal logo, tajuk sistem, kata laluan dan reset data pangkalan.
              </p>
            </div>

            <form onSubmit={handleSaveMasterPassword} className="space-y-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Kata Laluan Master Admin Baru
                </label>
                <div className="relative">
                  <input
                    type={showNewMasterPass ? 'text' : 'password'}
                    value={newMasterPass}
                    onChange={(e) => setNewMasterPass(e.target.value)}
                    placeholder="Masukkan kata laluan master baru..."
                    required
                    className="w-full p-2.5 pr-10 rounded-xl border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewMasterPass(!showNewMasterPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewMasterPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Sahkan Kata Laluan Master Admin Baru
                </label>
                <input
                  type={showNewMasterPass ? 'text' : 'password'}
                  value={confirmMasterPass}
                  onChange={(e) => setConfirmMasterPass(e.target.value)}
                  placeholder="Ulang semula kata laluan master..."
                  required
                  className="w-full p-2.5 rounded-xl border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 text-xs bg-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs transition shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Kata Laluan Master Admin</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* SECTION 3: Zon Keselamatan & Reset Data (Eksklusif Master Admin) */}
      <div className="bg-rose-50/70 border-2 border-rose-300 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-rose-950">
                  Tetapan Semula Data Asal (Eksklusif Master Admin)
                </h3>
                <span className="bg-rose-200 text-rose-900 text-[10px] font-black px-2 py-0.5 rounded-md uppercase">
                  Tindakan Kritikal
                </span>
              </div>
              <p className="text-xs text-rose-800 leading-relaxed mt-1 max-w-2xl">
                Tindakan ini akan memadamkan semua rekod murid, guru penasihat dan laporan kokurikulum sedia ada serta-merta, menjadikan pangkalan data kosong dan bersedia untuk muat naik fail Excel sebenar Sekolah Tinta. Hanya <strong>Master Admin</strong> diberi kuasa untuk melaksanakan fungsi ini.
              </p>
            </div>
          </div>

          <button
            onClick={onResetAllData}
            className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-2xl text-xs sm:text-sm shadow-md hover:shadow-lg transition cursor-pointer flex items-center space-x-2 shrink-0 self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Data Sekolah Tinta</span>
          </button>
        </div>
      </div>
    </div>
  );
};
