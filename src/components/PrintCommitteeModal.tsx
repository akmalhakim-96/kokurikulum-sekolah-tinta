import React from 'react';
import { Student, Teacher } from '../types';
import { Printer, X, Award, Users, CheckCircle, School } from 'lucide-react';

interface CommitteeMemberItem {
  student: Student;
  role: string;
}

interface PrintCommitteeModalProps {
  isOpen: boolean;
  onClose: () => void;
  unitName: string;
  category: string;
  members: CommitteeMemberItem[];
  teachers: Teacher[];
  academicYear?: string;
  schoolName?: string;
  badgeText?: string;
}

export const getPajskRolePoints = (role: string): number => {
  const r = (role || '').toLowerCase().trim();
  if (!r) return 4;

  // 10 Markah - Pengerusi, Ketua Rumah, Kapten Pasukan
  if ((r.includes('pengerusi') || r.includes('presiden')) && !r.includes('naib')) return 10;
  if (r.includes('ketua rumah') && !r.includes('penolong')) return 10;
  if ((r.includes('kapten') || r.includes('ketua pasukan')) && !r.includes('penolong')) return 10;
  if (r.includes('pegawai waran')) return 10;

  // 8 Markah - Naib Pengerusi, Penolong Kapten, Penolong Ketua Rumah, Setiausaha, Bendahari
  if (r.includes('naib pengerusi') || r.includes('timbalan')) return 8;
  if (r.includes('penolong kapten') || r.includes('penolong ketua pasukan')) return 8;
  if (r.includes('penolong ketua rumah')) return 8;
  if (r.includes('setiausaha') && !r.includes('penolong')) return 8;
  if (r.includes('bendahari') && !r.includes('penolong')) return 8;
  if (r.includes('staf sarjan') || r.includes('sarjan')) return 8;

  // 6 Markah - Penolong Setiausaha, Penolong Bendahari, Ahli Jawatankuasa (AJK)
  if (r.includes('penolong setiausaha')) return 6;
  if (r.includes('penolong bendahari')) return 6;
  if (r.includes('ahli jawatankuasa') || r.includes('ajk') || r.includes('jawatankuasa')) return 6;
  if (r.includes('koperal') || r.includes('lans koperal')) return 6;

  // 4 Markah - Ahli Aktif, Ahli Berdaftar
  if (r.includes('ahli aktif')) return 4;
  if (r.includes('ahli berdaftar')) return 4;
  if (r.includes('ahli')) return 4;

  // Default untuk peranan umum
  return 4;
};

export const getRoleRankWeight = (role: string): number => {
  const pts = getPajskRolePoints(role);
  const r = (role || '').toLowerCase();
  
  // 10 Markah
  if (r.includes('pengerusi') || r.includes('presiden')) return 100;
  if (r.includes('ketua rumah')) return 95;
  if (r.includes('kapten') || r.includes('ketua pasukan')) return 90;

  // 8 Markah
  if (r.includes('naib pengerusi') || r.includes('timbalan')) return 85;
  if (r.includes('penolong ketua rumah')) return 82;
  if (r.includes('penolong kapten')) return 80;
  if (r.includes('setiausaha')) return 78;
  if (r.includes('bendahari')) return 75;

  // 6 Markah
  if (r.includes('penolong setiausaha')) return 68;
  if (r.includes('penolong bendahari')) return 65;
  if (r.includes('ahli jawatankuasa') || r.includes('ajk')) return 60;

  // 4 Markah
  if (r.includes('ahli aktif')) return 45;
  if (r.includes('ahli berdaftar')) return 40;

  return pts * 10;
};

export const PrintCommitteeModal: React.FC<PrintCommitteeModalProps> = ({
  isOpen,
  onClose,
  unitName,
  category,
  members,
  teachers,
  academicYear = '2026',
  schoolName = 'Sekolah Tinta',
  badgeText = 'Glenmarie'
}) => {
  if (!isOpen) return null;

  // Find advisor teachers for this unit
  const advisorTeachers = teachers.filter(t => 
    (t.uniform === unitName) || 
    (t.club === unitName) || 
    (t.sports === unitName)
  );

  // Sort members by hierarchy
  const sortedMembers = [...members].sort((a, b) => {
    const weightA = getRoleRankWeight(a.role);
    const weightB = getRoleRankWeight(b.role);
    if (weightA !== weightB) return weightB - weightA;
    // Tie-breaker: class then name
    const classComp = a.student.class.localeCompare(b.student.class);
    if (classComp !== 0) return classComp;
    return a.student.name.localeCompare(b.student.name);
  });

  // Separate leadership roles from regular members (6 markah ke atas adalah AJK & Pemimpin)
  const committeeLeaders = sortedMembers.filter(m => getPajskRolePoints(m.role) >= 6);
  const generalMembers = sortedMembers.filter(m => getPajskRolePoints(m.role) < 6);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 print:p-0 print:bg-white print:static print:overflow-visible">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 print:border-none print:shadow-none print:max-w-none print:max-h-none print:rounded-none">
        
        {/* Modal Controls - Hidden when printing */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/10 text-amber-700 rounded-xl border border-amber-200">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Pratonton Carta Organisasi & Senarai AJK</h3>
              <p className="text-xs text-slate-500">{unitName} ({category}) &bull; Sesi {academicYear}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl text-xs shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 mr-2" />
              Cetak Dokumen
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="overflow-y-auto p-6 sm:p-10 print:p-4 print:overflow-visible text-slate-800 bg-white" id="printable-committee-area">
          
          {/* Official Letterhead */}
          <div className="border-b-2 border-slate-900 pb-4 mb-6 text-center">
            <div className="flex items-center justify-center space-x-3 mb-2">
              <div className="w-12 h-12 rounded-xl bg-amber-400 flex items-center justify-center font-black text-slate-900 text-xl shadow-xs print:border print:border-slate-800">
                ST
              </div>
              <div className="text-left">
                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-slate-900">{schoolName}</h1>
                <p className="text-xs font-semibold text-slate-600 tracking-wide uppercase">{badgeText} &bull; PENGURUSAN KOKURIKULUM & PAJSK</p>
              </div>
            </div>
            <div className="mt-3 py-1.5 px-4 bg-slate-100 rounded-lg inline-block border border-slate-300">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-slate-900">
                CARTA ORGANISASI AHLI JAWATANKUASA (AJK)
              </h2>
            </div>
            <div className="mt-2 text-xs font-bold text-slate-700">
              <span>UNIT: <strong className="text-slate-900 font-black uppercase">{unitName}</strong></span>
              <span className="mx-2">&bull;</span>
              <span>KATEGORI: <strong className="text-slate-900 font-black uppercase">{category}</strong></span>
              <span className="mx-2">&bull;</span>
              <span>TAHUN / SESI: <strong className="text-slate-900 font-black">{academicYear}</strong></span>
            </div>
          </div>

          {/* Guru Penasihat Box */}
          <div className="mb-6 p-4 rounded-xl border border-slate-300 bg-slate-50/50">
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider mb-2 flex items-center">
              <School className="w-4 h-4 mr-1.5 text-amber-600" />
              Senarai Guru Penasihat Unit
            </h3>
            {advisorTeachers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {advisorTeachers.map((t, idx) => (
                  <div key={t.id} className="text-xs bg-white p-2 rounded-lg border border-slate-200">
                    <span className="font-bold text-slate-900">{idx + 1}. {t.name}</span>
                    <span className="block text-[10px] text-slate-500">{t.role || 'Guru Penasihat'} &bull; {t.phone || '-'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs italic text-slate-500">Tiada rekod guru penasihat berdaftar secara khusus untuk unit ini.</p>
            )}
          </div>

          {/* Table: Barisan Ahli Jawatankuasa (AJK) */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider flex items-center">
                <Award className="w-4 h-4 mr-1.5 text-amber-600" />
                Barisan Ahli Jawatankuasa Utama (AJK)
              </h3>
              <span className="text-[11px] font-bold text-slate-600">Jumlah Jawatan: {committeeLeaders.length} orang</span>
            </div>

            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-900 uppercase font-black tracking-wider text-[10px]">
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-10">Bil</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-44">Jawatan</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Nama Murid</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-24">Kelas</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-28">Peringkat</th>
                    <th className="py-2.5 px-3 text-center w-24">Markah PAJSK</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {committeeLeaders.length > 0 ? (
                    committeeLeaders.map((m, idx) => {
                      const pts = getPajskRolePoints(m.role);
                      return (
                        <tr key={m.student.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                          <td className="py-2 px-3 border-r border-slate-200 text-center font-bold text-slate-600">{idx + 1}</td>
                          <td className="py-2 px-3 border-r border-slate-200 font-extrabold text-slate-900">{m.role}</td>
                          <td className="py-2 px-3 border-r border-slate-200 font-bold text-slate-800">
                            {m.student.name}
                            {m.student.studentId && <span className="block text-[9px] text-slate-400 font-normal">{m.student.studentId}</span>}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-200 text-center font-semibold text-slate-700">{m.student.class}</td>
                          <td className="py-2 px-3 border-r border-slate-200 text-center text-slate-600">
                            {m.student.level === 'Rendah' ? 'Sek. Rendah' : 'Sek. Menengah'}
                          </td>
                          <td className="py-2 px-3 text-center font-black text-amber-900 bg-amber-50/40">
                            {pts} Markah
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-500 italic">
                        Belum ada Ahli Jawatankuasa (AJK) yang dilantik untuk unit ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table: Senarai Ahli Biasa */}
          {generalMembers.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider flex items-center">
                  <Users className="w-4 h-4 mr-1.5 text-slate-600" />
                  Senarai Keahlian / Ahli Biasa
                </h3>
                <span className="text-[11px] font-bold text-slate-600">Jumlah Ahli: {generalMembers.length} orang</span>
              </div>

              <div className="border border-slate-300 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-900 uppercase font-black tracking-wider text-[10px]">
                      <th className="py-2 px-3 border-r border-slate-300 text-center w-10">Bil</th>
                      <th className="py-2 px-3 border-r border-slate-300">Nama Murid</th>
                      <th className="py-2 px-3 border-r border-slate-300 text-center w-24">Kelas</th>
                      <th className="py-2 px-3 border-r border-slate-300 text-center w-36">Jawatan / Status</th>
                      <th className="py-2 px-3 text-center w-24">Markah PAJSK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {generalMembers.map((m, idx) => (
                      <tr key={m.student.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                        <td className="py-1.5 px-3 border-r border-slate-200 text-center font-bold text-slate-600">{idx + 1}</td>
                        <td className="py-1.5 px-3 border-r border-slate-200 font-semibold text-slate-800">{m.student.name}</td>
                        <td className="py-1.5 px-3 border-r border-slate-200 text-center text-slate-700">{m.student.class}</td>
                        <td className="py-1.5 px-3 border-r border-slate-200 text-center text-slate-600">{m.role || 'Ahli Biasa'}</td>
                        <td className="py-1.5 px-3 text-center font-bold text-slate-700">{getPajskRolePoints(m.role)} Markah</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pengesahan Rasmi Footer */}
          <div className="mt-12 pt-6 border-t border-slate-300 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs text-slate-700 print:break-inside-avoid">
            <div>
              <p className="font-semibold">Disediakan Oleh:</p>
              <div className="h-16 border-b border-dashed border-slate-400 mt-2"></div>
              <p className="mt-2 font-bold text-slate-900">(Guru Penasihat Unit)</p>
              <p className="text-[10px] text-slate-500">Tarikh:</p>
            </div>
            <div>
              <p className="font-semibold">Disahkan Oleh:</p>
              <div className="h-16 border-b border-dashed border-slate-400 mt-2"></div>
              <p className="mt-2 font-bold text-slate-900">(Penyelaras Kokurikulum)</p>
              <p className="text-[10px] text-slate-500">Tarikh:</p>
            </div>
            <div>
              <p className="font-semibold">Disemak & Diluluskan:</p>
              <div className="h-16 border-b border-dashed border-slate-400 mt-2"></div>
              <p className="mt-2 font-bold text-slate-900">(Penolong Kanan Kokurikulum)</p>
              <p className="text-[10px] text-slate-500">Tarikh:</p>
            </div>
          </div>

          <div className="mt-8 text-center text-[10px] text-slate-400 border-t border-slate-200 pt-3">
            Dokumen ini dijana secara automatik oleh Sistem Pengurusan Kokurikulum & PAJSK {schoolName} &bull; Dicetak pada {new Date().toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>

        </div>
      </div>
    </div>
  );
};
