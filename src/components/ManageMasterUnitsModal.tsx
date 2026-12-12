import React, { useState } from 'react';
import { CoCuMasterUnits, AdminRole } from '../types';
import { DEFAULT_COCU_MASTER_UNITS } from '../data/initialData';
import { 
  X, 
  Shield, 
  Trophy, 
  Palette, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  RotateCcw, 
  Lock, 
  AlertCircle,
  Sparkles,
  Layers,
  Crown
} from 'lucide-react';

interface ManageMasterUnitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterUnits: CoCuMasterUnits;
  onSaveMasterUnits: (units: CoCuMasterUnits) => void;
  isAdmin: boolean;
  adminRole: AdminRole;
  onRequestAdminLogin: () => void;
}

type ActiveCategory = 'uniforms' | 'sports' | 'clubs';

export const ManageMasterUnitsModal: React.FC<ManageMasterUnitsModalProps> = ({
  isOpen,
  onClose,
  masterUnits,
  onSaveMasterUnits,
  isAdmin,
  adminRole,
  onRequestAdminLogin
}) => {
  const [activeTab, setActiveTab] = useState<ActiveCategory>('uniforms');
  const [newUnitName, setNewUnitName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isAuthorized = isAdmin && (adminRole === 'admin' || adminRole === 'master_admin');

  const currentList = masterUnits[activeTab] || [];

  const handleAddUnit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isAuthorized) {
      onRequestAdminLogin();
      return;
    }

    const trimmed = newUnitName.trim();
    if (!trimmed) {
      setInputError('Sila masukkan nama unit.');
      return;
    }

    if (currentList.some(item => item.toLowerCase() === trimmed.toLowerCase())) {
      setInputError('Nama unit ini sudah wujud dalam senarai.');
      return;
    }

    const updatedList = [...currentList, trimmed];
    const updatedUnits: CoCuMasterUnits = {
      ...masterUnits,
      [activeTab]: updatedList
    };

    onSaveMasterUnits(updatedUnits);
    setNewUnitName('');
    setInputError(null);
  };

  const handleStartEdit = (index: number, val: string) => {
    if (!isAuthorized) {
      onRequestAdminLogin();
      return;
    }
    setEditingIndex(index);
    setEditingValue(val);
  };

  const handleSaveEdit = (index: number) => {
    const trimmed = editingValue.trim();
    if (!trimmed) return;

    const updatedList = [...currentList];
    updatedList[index] = trimmed;

    const updatedUnits: CoCuMasterUnits = {
      ...masterUnits,
      [activeTab]: updatedList
    };

    onSaveMasterUnits(updatedUnits);
    setEditingIndex(null);
    setEditingValue('');
  };

  const handleDeleteUnit = (index: number) => {
    if (!isAuthorized) {
      onRequestAdminLogin();
      return;
    }

    const updatedList = currentList.filter((_, i) => i !== index);
    const updatedUnits: CoCuMasterUnits = {
      ...masterUnits,
      [activeTab]: updatedList
    };

    onSaveMasterUnits(updatedUnits);
  };

  const handleClearCategory = () => {
    if (!isAuthorized) {
      onRequestAdminLogin();
      return;
    }

    if (window.confirm(`Adakah anda pasti ingin mengosongkan semua senarai bagi kategori ini?`)) {
      const updatedUnits: CoCuMasterUnits = {
        ...masterUnits,
        [activeTab]: []
      };
      onSaveMasterUnits(updatedUnits);
      setInputError(null);
    }
  };

  const getCategoryMeta = () => {
    switch (activeTab) {
      case 'uniforms':
        return {
          title: 'Unit Beruniform',
          desc: 'Senarai pilihan dropdown bagi Penasihat Unit Beruniform guru dan murid',
          icon: Shield,
          color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
          activeBtn: 'bg-emerald-700 text-white',
          placeholder: 'Cth: Pengakap Kanak-Kanak / BSMM / KRS / Kadet Bomba'
        };
      case 'sports':
        return {
          title: 'Sukan & Permainan',
          desc: 'Senarai pilihan dropdown bagi Penasihat Sukan & Permainan guru dan murid',
          icon: Trophy,
          color: 'text-amber-700 bg-amber-50 border-amber-200',
          activeBtn: 'bg-amber-600 text-white',
          placeholder: 'Cth: Kelab Pickleball / Badminton / Catur / Futsal'
        };
      case 'clubs':
        return {
          title: 'Kelab & Persatuan',
          desc: 'Senarai pilihan dropdown bagi Penasihat Kelab & Persatuan guru dan murid',
          icon: Palette,
          color: 'text-purple-700 bg-purple-50 border-purple-200',
          activeBtn: 'bg-purple-700 text-white',
          placeholder: 'Cth: Kelab Media / Robotik / Usahawan / Bahasa'
        };
    }
  };

  const meta = getCategoryMeta();

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base leading-snug">
                Pengurusan Senarai Pilihan Unit (Scroll Down)
              </h3>
              <p className="text-[11px] text-slate-300">
                Hanya Admin & Master Admin boleh menambah atau mengubah senarai unit
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security Warning If Not Admin */}
        {!isAuthorized && (
          <div className="bg-amber-50 border-b border-amber-200 p-4 text-xs flex items-center justify-between text-amber-900">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Mod Lihat Sahaja. Sila log masuk sebagai Pentadbir untuk menambah atau memadam unit.</span>
            </div>
            <button
              onClick={onRequestAdminLogin}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-3 py-1 rounded-lg text-xs transition cursor-pointer"
            >
              Log Masuk Admin
            </button>
          </div>
        )}

        {/* Category Tabs */}
        <div className="p-4 bg-slate-50 border-b border-slate-200">
          <div className="grid grid-cols-3 gap-2 text-xs font-bold">
            <button
              onClick={() => {
                setActiveTab('uniforms');
                setInputError(null);
                setEditingIndex(null);
              }}
              className={`p-2.5 rounded-2xl flex items-center justify-center gap-2 transition cursor-pointer border ${
                activeTab === 'uniforms'
                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span className="truncate">1. Unit Beruniform</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === 'uniforms' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
              }`}>
                {masterUnits.uniforms?.length || 0}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('sports');
                setInputError(null);
                setEditingIndex(null);
              }}
              className={`p-2.5 rounded-2xl flex items-center justify-center gap-2 transition cursor-pointer border ${
                activeTab === 'sports'
                  ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span className="truncate">2. Sukan & Permainan</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === 'sports' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
              }`}>
                {masterUnits.sports?.length || 0}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('clubs');
                setInputError(null);
                setEditingIndex(null);
              }}
              className={`p-2.5 rounded-2xl flex items-center justify-center gap-2 transition cursor-pointer border ${
                activeTab === 'clubs'
                  ? 'bg-purple-700 text-white border-purple-800 shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span className="truncate">3. Kelab & Persatuan</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === 'clubs' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
              }`}>
                {masterUnits.clubs?.length || 0}
              </span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-grow text-xs sm:text-sm">
          
          {/* Header Info */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <meta.icon className="w-4 h-4 text-indigo-600" />
                <span>Senarai Pilihan: {meta.title}</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {meta.desc}
              </p>
            </div>
            <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl">
              {currentList.length} Unit Tersedia
            </span>
          </div>

          {/* Add New Unit Form (Authorized Admin only) */}
          {isAuthorized ? (
            <form onSubmit={handleAddUnit} className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <label className="block text-xs font-bold text-slate-800">
                Tambah Jenis Unit Baharu ke dalam Pilihan Scroll Down:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newUnitName}
                  onChange={(e) => {
                    setNewUnitName(e.target.value);
                    if (inputError) setInputError(null);
                  }}
                  placeholder={meta.placeholder}
                  className="flex-1 p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-xs sm:text-sm font-medium"
                />
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Unit</span>
                </button>
              </div>
              {inputError && (
                <p className="text-xs text-rose-600 font-semibold flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{inputError}</span>
                </p>
              )}
            </form>
          ) : (
            <div className="p-3 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center text-slate-500 text-xs">
              Sila log masuk sebagai pentadbir untuk menambah unit ke dalam senarai ini.
            </div>
          )}

          {/* Units List */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
              Unit Yang Sedang Dibenarkan Dalam Pendaftaran:
            </div>

            {currentList.length === 0 ? (
              <div className="text-center py-8 px-4 text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <p className="font-semibold text-slate-600 mb-1">Senarai ini masih kosong.</p>
                <p className="text-xs text-slate-500">
                  Master Admin atau Admin belum memasukkan unit. Sila masukkan nama unit di atas untuk memaparkannya dalam dropdown pilihan pendaftaran.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {currentList.map((unitName, idx) => {
                  const isEditing = editingIndex === idx;

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition group"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                        <span className="w-5 h-5 rounded-lg bg-slate-100 text-slate-600 font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>

                        {isEditing ? (
                          <input
                            type="text"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            className="flex-1 p-1.5 border border-indigo-400 rounded-lg text-xs font-bold focus:outline-none"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(idx);
                              if (e.key === 'Escape') setEditingIndex(null);
                            }}
                          />
                        ) : (
                          <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                            {unitName}
                          </span>
                        )}
                      </div>

                      {/* Action buttons */}
                      {isAuthorized && (
                        <div className="flex items-center space-x-1 shrink-0 ml-2">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleSaveEdit(idx)}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                title="Simpan"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingIndex(null)}
                                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg transition"
                                title="Batal"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleStartEdit(idx, unitName)}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                                title="Kemaskini Nama Unit"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteUnit(idx)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                title="Padam Dari Pilihan Dropdown"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {isAuthorized ? (
            <button
              type="button"
              onClick={handleClearCategory}
              disabled={currentList.length === 0}
              className={`text-xs font-bold flex items-center gap-1.5 py-1.5 px-3 rounded-xl transition cursor-pointer ${
                currentList.length === 0
                  ? 'text-slate-400 opacity-50 cursor-not-allowed'
                  : 'text-slate-600 hover:text-rose-600 hover:bg-rose-50'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kosongkan Kategori Ini</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Dikekalkan selamat di Firebase Cloud</span>
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer shadow-xs ml-auto"
          >
            Selesai / Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
