import React, { useState } from 'react';
import { ActivityReport, CoCuCategory, SchoolLevel } from '../types';
import { FilePlus, X } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (report: ActivityReport) => void;
  defaultScheduleId?: string;
  defaultCategory?: CoCuCategory;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  onSave,
  defaultScheduleId,
  defaultCategory = 'Unit Beruniform'
}) => {
  const [unitName, setUnitName] = useState('');
  const [category, setCategory] = useState<CoCuCategory>(defaultCategory);
  const [level, setLevel] = useState<SchoolLevel>('ALL');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('2:30 PM - 3:30 PM');
  const [venue, setVenue] = useState('');
  const [teacherInCharge, setTeacherInCharge] = useState('');
  const [attendeeCount, setAttendeeCount] = useState<number>(0);
  const [totalStudents, setTotalStudents] = useState<number>(0);
  const [summary, setSummary] = useState('');
  const [highlights, setHighlights] = useState('');
  const [nextPlan, setNextPlan] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newReport: ActivityReport = {
      id: 'rpt-' + Date.now(),
      scheduleId: defaultScheduleId,
      unitName: unitName.trim(),
      category,
      level,
      date,
      time,
      venue,
      teacherInCharge: teacherInCharge.trim(),
      attendeeCount: Number(attendeeCount),
      totalStudents: Number(totalStudents),
      summary: summary.trim(),
      highlights: highlights.trim(),
      nextPlan: nextPlan.trim(),
      createdAt: new Date().toISOString()
    };
    onSave(newReport);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <h3 className="font-bold text-sm sm:text-base flex items-center space-x-2">
            <FilePlus className="w-4 h-4 text-indigo-400" />
            <span>Isi Laporan Aktiviti Mingguan Kokurikulum</span>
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
              Nama Unit / Kelab / Pasukan Sukan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              placeholder="Contoh: Pengakap Muda / Kelab Pickleball"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CoCuCategory)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-semibold"
              >
                <option value="Unit Beruniform">🛡️ Unit Beruniform</option>
                <option value="Sukan & Permainan">⚽ Sukan & Permainan</option>
                <option value="Kelab & Persatuan">🎨 Kelab & Persatuan</option>
                <option value="Umum/Munasabah">📢 Umum</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Peringkat</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as SchoolLevel)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 font-semibold"
              >
                <option value="ALL">Semua (Rendah & Menengah)</option>
                <option value="Rendah">Sekolah Rendah</option>
                <option value="Menengah">Sekolah Menengah</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Tarikh Aktiviti <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Tempat</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="DEWAN UTAMA / MAKERS LAB"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block font-bold text-slate-800 mb-1">Bil. Hadir</label>
              <input
                type="number"
                min="0"
                value={attendeeCount}
                onChange={(e) => setAttendeeCount(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-center font-bold"
              />
            </div>
            <div className="col-span-1">
              <label className="block font-bold text-slate-800 mb-1">Jumlah Ahli</label>
              <input
                type="number"
                min="1"
                value={totalStudents}
                onChange={(e) => setTotalStudents(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 text-center font-bold"
              />
            </div>
            <div className="col-span-1">
              <label className="block font-bold text-slate-800 mb-1">Peratus</label>
              <div className="p-2.5 bg-slate-100 rounded-xl font-black text-teal-800 text-center text-xs">
                {totalStudents ? Math.round((attendeeCount / totalStudents) * 100) : 0}%
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Guru Penasihat Bertugas <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={teacherInCharge}
              onChange={(e) => setTeacherInCharge(e.target.value)}
              placeholder="Contoh: Cikgu Rosli & Puan Noraini"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Ringkasan Aktiviti Dijalankan <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Jelaskan aktiviti teori/amali, pengenalan modul, latihan kemahiran, serta respons murid semasa sesi..."
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">Sorotan / Pencapaian / Isu</label>
            <input
              type="text"
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              placeholder="Contoh: 100% murid memakai kemeja-T seragam lengkap. Penglibatan cemerlang."
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">Rancangan Perjumpaan Seterusnya</label>
            <input
              type="text"
              value={nextPlan}
              onChange={(e) => setNextPlan(e.target.value)}
              placeholder="Contoh: Latihan ikatan gajet perkhemahan dan pertolongan cemas."
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500"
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
              Simpan Laporan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
