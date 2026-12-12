import React, { useState, useEffect } from 'react';
import { ScheduleItem, CoCuCategory, SchoolLevel } from '../types';
import { CalendarPlus, X, Calendar, Clock, MapPin } from 'lucide-react';

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (scheduleData: Partial<ScheduleItem>) => void;
  scheduleToEdit?: ScheduleItem | null;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  scheduleToEdit
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CoCuCategory>('Unit Beruniform');
  const [target, setTarget] = useState<SchoolLevel>('ALL');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('1:30 PM - 3:30 PM');
  const [venue, setVenue] = useState('HALL & MAKERS LAB');
  const [notes, setNotes] = useState('');
  const [sessionNumber, setSessionNumber] = useState<number>(1);

  useEffect(() => {
    if (scheduleToEdit) {
      setTitle(scheduleToEdit.title || '');
      setCategory(scheduleToEdit.category || 'Unit Beruniform');
      setTarget(scheduleToEdit.target || 'ALL');
      setDate(scheduleToEdit.date || '');
      setTime(scheduleToEdit.time || '1:30 PM - 3:30 PM');
      setVenue(scheduleToEdit.venue || '');
      setNotes(scheduleToEdit.notes || '');
      setSessionNumber(scheduleToEdit.sessionNumber || 1);
    } else {
      setTitle('');
      setCategory('Unit Beruniform');
      setTarget('ALL');
      setDate(new Date().toISOString().slice(0, 10));
      setTime('1:30 PM - 3:30 PM');
      setVenue('HALL & MAKERS LAB');
      setNotes('');
      setSessionNumber(1);
    }
  }, [scheduleToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: scheduleToEdit?.id,
      title: title.trim(),
      category,
      target,
      date,
      time: time.trim(),
      venue: venue.trim(),
      notes: notes.trim(),
      sessionNumber: Number(sessionNumber)
    });
    onClose();
  };

  const quickVenues = [
    'DEWAN UTAMA (HALL)',
    'MAKERS LAB',
    'FOYER LEVEL 3',
    'FOYER LEVEL 4',
    '3 INSPIRER',
    '3 DESIGNER',
    '5 LEADER',
    'MAKERS CAFE & GREEN AREA'
  ];

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <h3 className="font-bold text-sm sm:text-base flex items-center space-x-2">
            <CalendarPlus className="w-4 h-4 text-indigo-400" />
            <span>{scheduleToEdit ? 'Kemaskini Perjumpaan Takwim' : 'Rancang Perjumpaan Baru'}</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs sm:text-sm flex-grow">
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Tajuk Sesi / Aktiviti Perjumpaan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Sukan: Pickleball - Kemahiran Servis & Perlawanan Ujian"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Kategori Kokurikulum <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CoCuCategory)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
              >
                <option value="Unit Beruniform">🛡️ Unit Beruniform</option>
                <option value="Sukan & Permainan">⚽ Sukan & Permainan</option>
                <option value="Kelab & Persatuan">🎨 Kelab & Persatuan</option>
                <option value="Umum/Munasabah">📢 Perhimpunan / Umum</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Sasaran Peringkat <span className="text-rose-500">*</span>
              </label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value as SchoolLevel)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
              >
                <option value="ALL">Semua (Rendah & Menengah)</option>
                <option value="Rendah">Sekolah Rendah Sahaja</option>
                <option value="Menengah">Sekolah Menengah Sahaja</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block font-bold text-slate-800 mb-1">Sesi Ke-</label>
              <input
                type="number"
                min="1"
                max="20"
                value={sessionNumber}
                onChange={(e) => setSessionNumber(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-center font-bold"
              />
            </div>
            <div className="col-span-2">
              <label className="block font-bold text-slate-800 mb-1">
                Tarikh Perjumpaan <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Masa / Tempoh Aktiviti <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="Contoh: 1:30 PM - 3:30 PM"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Lokasi / Zon Tempat Perjumpaan
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Contoh: HALL & FOYER LEVEL 4"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {/* Quick Venue Badges */}
            <div className="flex flex-wrap gap-1 mt-1.5">
              {quickVenues.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVenue(v)}
                  className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md transition cursor-pointer font-medium"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Objektif & Catatan Persediaan
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ringkasan aktiviti, alatan yang diperlukan, atau pakaian uniform yang wajib dipakai..."
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="pt-3 flex justify-end space-x-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs transition cursor-pointer"
            >
              {scheduleToEdit ? 'Simpan Jadual' : 'Tambah Takwim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
