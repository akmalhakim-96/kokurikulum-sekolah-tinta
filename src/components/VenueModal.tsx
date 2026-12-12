import React from 'react';
import { VenueGuide, CoCuMasterUnits } from '../types';
import { MapPin, X, Building, Shield, Trophy, Palette, Users, Wrench, AlertCircle } from 'lucide-react';

interface VenueModalProps {
  isOpen: boolean;
  onClose: () => void;
  venues: VenueGuide[];
  masterUnits?: CoCuMasterUnits;
}

export const VenueModal: React.FC<VenueModalProps> = ({ 
  isOpen, 
  onClose, 
  venues,
  masterUnits = { uniforms: [], sports: [], clubs: [] } 
}) => {
  if (!isOpen) return null;

  const uniformsList = masterUnits.uniforms || [];
  const sportsList = masterUnits.sports || [];
  const clubsList = masterUnits.clubs || [];

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">Panduan Zon Tempat Aktiviti Kokurikulum</h3>
              <p className="text-[11px] text-slate-400">Kampus Sekolah Tinta Glenmarie (2026)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto text-xs">
          <p className="text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            Panduan rasmi agihan ruang dan zon perjumpaan mingguan aktiviti kokurikulum bagi memastikan kelancaran pergerakan murid serta kawalan keselamatan guru penasihat Sekolah Tinta Glenmarie.
          </p>

          {/* 3 Categories Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-2">
              <h4 className="font-bold text-emerald-900 border-b border-emerald-200 pb-1.5 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-700" />
                <span>🛡️ Unit Beruniform</span>
              </h4>
              {uniformsList.length > 0 ? (
                <ul className="space-y-1 text-slate-700 text-[11px] leading-relaxed">
                  {uniformsList.map((u, i) => (
                    <li key={i}>• <strong>{u}</strong></li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-400 italic">Belum dimasukkan oleh Master Admin.</p>
              )}
            </div>

            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl space-y-2">
              <h4 className="font-bold text-amber-900 border-b border-amber-200 pb-1.5 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-700" />
                <span>⚽ Sukan & Permainan</span>
              </h4>
              {sportsList.length > 0 ? (
                <ul className="space-y-1 text-slate-700 text-[11px] leading-relaxed">
                  {sportsList.map((u, i) => (
                    <li key={i}>• <strong>{u}</strong></li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-400 italic">Belum dimasukkan oleh Master Admin.</p>
              )}
            </div>

            <div className="bg-purple-50 border border-purple-200 p-4 rounded-2xl space-y-2">
              <h4 className="font-bold text-purple-900 border-b border-purple-200 pb-1.5 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-purple-700" />
                <span>🎨 Kelab & Persatuan</span>
              </h4>
              {clubsList.length > 0 ? (
                <ul className="space-y-1 text-slate-700 text-[11px] leading-relaxed">
                  {clubsList.map((u, i) => (
                    <li key={i}>• <strong>{u}</strong></li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-slate-400 italic">Belum dimasukkan oleh Master Admin.</p>
              )}
            </div>
          </div>

          {/* Detailed Venue Cards */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 text-sm">Spesifikasi Fasiliti & Peralatan Mengikut Zon</h4>
            {venues.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {venues.map((v) => (
                  <div key={v.id} className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs space-y-2.5">
                    <div className="flex justify-between items-start">
                      <h5 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                        <Building className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{v.venueName}</span>
                      </h5>
                      <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                        {v.levelFloor}
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px] text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span><strong>Kapasiti:</strong> {v.capacity}</span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span><strong>Peralatan:</strong> {v.equipment}</span>
                      </p>
                    </div>

                    {v.unitsAssigned && v.unitsAssigned.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                        {v.unitsAssigned.map((u, i) => (
                          <span key={i} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                            {u}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 italic space-y-1">
                <AlertCircle className="w-5 h-5 mx-auto text-slate-400" />
                <p>Tiada panduan fasiliti atau zon fizikal didaftarkan. Master Admin boleh mengemaskini maklumat ini.</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
};
