import React, { useState } from 'react';
import { 
  SlidersHorizontal, 
  RotateCcw, 
  CheckCircle2, 
  Lock, 
  UserCheck,
  BookOpen
} from 'lucide-react';
import { SystemSettings, User } from '../types';
import { storageService } from '../services/storageService';
import { MonitorCalculationKnowledgePanel } from '../components/settings/MonitorCalculationKnowledgePanel';
import { useLanguage } from '../i18n';

interface SystemSettingsViewProps {
  onNavigate?: (route: string) => void;
}

export const SystemSettingsView: React.FC<SystemSettingsViewProps> = () => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const tr = (th: string, en: string, ko: string) => (isTH ? th : isKO ? ko : en);

  const [settings, setSettings] = useState<SystemSettings>(storageService.getSettings());
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'THRESHOLDS' | 'CALCULATION_GUIDE'>('THRESHOLDS');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.updateSettings(settings);
    if (settings.stageDisplayMode) {
      localStorage.setItem('findie_tv_layout_mode', settings.stageDisplayMode);
    }
    setSuccessMsg(
      tr(
        'บันทึกการตั้งค่าเกณฑ์และรูปแบบระบบเรียบร้อยแล้ว!',
        'System thresholds and display settings saved successfully!',
        '임계값 및 화면 설정이 성공적으로 저장되었습니다!'
      )
    );
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleResetSeed = () => {
    const confirmMsg = tr(
      'คุณแน่ใจหรือไม่ว่าต้องการรีเซ็ตข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้นจากไฟล์ Excel (31.01.2025)? ข้อมูลการแก้ไขและการป้อนสโตรกล่าสุดจะถูกกู้คืนเป็นค่าเริ่มต้นของโรงงาน',
      'Are you sure you want to reset all data back to the initial Excel seed (31.01.2025)? Recent edits and stroke entries will be restored to factory defaults.',
      '모든 데이터를 초기 Excel 기준 데이터(31.01.2025)로 초기화하시겠습니까? 최근 수정 내역과 타수 입력 데이터가 공장 초기값으로 복원됩니다.'
    );
    if (window.confirm(confirmMsg)) {
      storageService.resetToSeedData();
      setSettings(storageService.getSettings());
      setSuccessMsg(
        tr(
          'รีเซ็ตข้อมูลระบบกลับสู่ชุดข้อมูล Excel (31.01.2025) สำเร็จแล้ว!',
          'System data restored to initial Excel seed (31.01.2025) successfully!',
          '시스템 데이터가 초기 Excel 기준 데이터(31.01.2025)로 복원되었습니다!'
        )
      );
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Top Header */}
      <div className="liquid-glass-card border border-white/10 rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-cyan-400" />
            <span>
              {tr(
                'ตั้งค่าระบบและเกณฑ์แจ้งเตือน (System Settings & Thresholds)',
                'System Settings & Thresholds',
                '시스템 설정 및 경고 임계값 (System Settings & Thresholds)'
              )}
            </span>
          </h2>
          <p className="text-sm text-slate-400 mt-1 font-sans">
            {tr(
              'กำหนดค่าเกณฑ์แจ้งเตือนอายุแม่พิมพ์ (Life Thresholds) โหมดการแสดงผลหน้าจอ TV และกู้คืนชุดข้อมูลระบบ',
              'Configure die life alert thresholds, TV dashboard display density, and system seed data recovery.',
              '금형 수명 경고 임계값(Life Thresholds), TV 대시보드 표시 모드 및 시스템 초기 데이터 복원을 설정합니다.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetSeed}
          className="liquid-pill flex items-center gap-2 px-5 py-2.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-500/40 font-bold rounded-full text-xs transition-all shadow font-mono cursor-pointer active:scale-95 shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{tr('RESET TO SEED DATA', 'RESET TO SEED DATA', '초기 데이터 복원 (RESET)')}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 rounded-2xl text-sm flex items-center gap-2.5 animate-fadeIn shadow-lg">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Sub-Function Tabs inside System Settings */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-950/80 border border-white/10 rounded-2xl w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab('THRESHOLDS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
            activeSubTab === 'THRESHOLDS'
              ? 'bg-cyan-500 text-slate-950 shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>
            {tr('ตั้งค่าเกณฑ์และหน้าจอ', 'Thresholds & Display Settings', '임계값 및 화면 설정')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('CALCULATION_GUIDE')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
            activeSubTab === 'CALCULATION_GUIDE'
              ? 'bg-cyan-500 text-slate-950 shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>
            {tr('คลังความรู้หลักการคำนวณ Monitor', 'Monitor Calculation Logic & Formula', '모니터링 계산 로직 및 공식')}
          </span>
        </button>
      </div>

      {activeSubTab === 'CALCULATION_GUIDE' ? (
        <MonitorCalculationKnowledgePanel settings={settings} />
      ) : (
      /* Settings Form: Life Percentage Thresholds */
      <div className="liquid-glass-card border border-white/10 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl">
            <h3 className="font-bold text-slate-100 border-b border-white/10 pb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block shadow-[0_0_8px_rgba(6,182,212,0.8)]"></span>
              <span>
                {tr(
                  'Life Percentage Thresholds (เกณฑ์ขีดจำกัดการแจ้งเตือนช็อตสะสม)',
                  'Life Percentage Thresholds (Cumulative Shot Alert Limits)',
                  'Life Percentage Thresholds (누적 타수 경고 임계값 기준)'
                )}
              </span>
            </h3>

            <form onSubmit={handleSave} className="space-y-5 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-black/40 p-4 rounded-2xl border border-yellow-500/30 space-y-1.5">
                  <label className="block text-yellow-300 font-bold text-xs">
                    WARNING Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.warningThresholdPercent}
                    onChange={e => setSettings({ ...settings, warningThresholdPercent: parseInt(e.target.value, 10) || 70 })}
                    className="liquid-input w-full rounded-xl px-3 py-2 text-yellow-300 font-bold text-lg"
                  />
                  <div className="text-[10px] text-slate-400 font-sans">
                    {tr(
                      'เตือนเริ่มต้น: ค่ามาตรฐาน 70% (เน้นแถบสีเหลือง)',
                      'Initial watch alert: Standard 70% (Yellow highlight)',
                      '초기 주의 경고: 기본값 70% (노란색 표시)'
                    )}
                  </div>
                </div>

                <div className="bg-black/40 p-4 rounded-2xl border border-amber-500/30 space-y-1.5">
                  <label className="block text-amber-400 font-bold text-xs">
                    PREPARE Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.prepareThresholdPercent}
                    onChange={e => setSettings({ ...settings, prepareThresholdPercent: parseInt(e.target.value, 10) || 85 })}
                    className="liquid-input w-full rounded-xl px-3 py-2 text-amber-400 font-bold text-lg"
                  />
                  <div className="text-[10px] text-slate-400 font-sans">
                    {tr(
                      'เตรียมอะไหล่: ค่ามาตรฐาน 85% (เน้นแถบสีส้ม)',
                      'Prepare spare parts: Standard 85% (Amber highlight)',
                      '예비 부품 준비: 기본값 85% (주황색 표시)'
                    )}
                  </div>
                </div>

                <div className="bg-black/40 p-4 rounded-2xl border border-rose-500/30 space-y-1.5">
                  <label className="block text-rose-400 font-bold text-xs">
                    CRITICAL Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.criticalThresholdPercent}
                    onChange={e => setSettings({ ...settings, criticalThresholdPercent: parseInt(e.target.value, 10) || 95 })}
                    className="liquid-input w-full rounded-xl px-3 py-2 text-rose-400 font-bold text-lg"
                  />
                  <div className="text-[10px] text-slate-400 font-sans">
                    {tr(
                      'วิกฤต/ต้องเจียร: ค่ามาตรฐาน 95% (แจ้งเตือนแดง+เสียง)',
                      'Critical / Regrind required: Standard 95% (Red alert + sound)',
                      '위험 / 연마 필요: 기본값 95% (빨간색 경고 + 알림음)'
                    )}
                  </div>
                </div>
              </div>

              {/* Stage Layout Mode Setting */}
              <div className="bg-black/30 p-4 rounded-2xl border border-white/10 space-y-2.5">
                <label className="block text-cyan-300 font-bold text-sm">
                  {tr(
                    'Default Stage Monitor Display Mode (โหมดการแสดงผลของ Stage บนหน้าจอ)',
                    'Default Stage Monitor Display Mode',
                    '기본 스테이지 모니터 표시 모드 (Default Stage Monitor Display Mode)'
                  )}
                </label>
                <p className="text-xs text-slate-400 font-sans">
                  {tr(
                    'เลือกระดับความหนาแน่นในการแสดงผลแถวข้อมูลแม่พิมพ์บนหน้าจอ TV Dashboard',
                    'Choose row display density for die tooling status on the TV Dashboard.',
                    'TV 대시보드에 표시되는 금형 스테이지 행의 밀도를 선택하세요.'
                  )}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    (settings.stageDisplayMode || 'DETAILED') === 'DETAILED'
                      ? 'bg-cyan-950/40 border-cyan-400/50 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:border-white/20'
                  }`}>
                    <input
                      type="radio"
                      name="stageDisplayMode"
                      value="DETAILED"
                      checked={(settings.stageDisplayMode || 'DETAILED') === 'DETAILED'}
                      onChange={() => setSettings({ ...settings, stageDisplayMode: 'DETAILED' })}
                      className="mt-0.5 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div>
                      <div className="font-bold text-xs text-white">
                        {tr('Detailed Mode (มาตรฐาน)', 'Detailed Mode (Standard)', 'Detailed Mode (대형 TV 표준)')}
                      </div>
                      <div className="text-[11px] text-slate-400 font-sans mt-0.5">
                        {tr(
                          'ตัวเลขขนาดใหญ่พิเศษ เหมาะสำหรับหน้าจอ TV ขนาดใหญ่ 55"+ และมองจากระยะไกล',
                          'Extra-large numerals optimized for 55"+ factory TV screens and long-distance viewing.',
                          '55인치 이상 대형 TV 및 원거리 식별에 최적화된 대형 숫자 표시 모드입니다.'
                        )}
                      </div>
                    </div>
                  </label>

                  <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    settings.stageDisplayMode === 'COMPACT'
                      ? 'bg-cyan-950/40 border-cyan-400/50 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:border-white/20'
                  }`}>
                    <input
                      type="radio"
                      name="stageDisplayMode"
                      value="COMPACT"
                      checked={settings.stageDisplayMode === 'COMPACT'}
                      onChange={() => setSettings({ ...settings, stageDisplayMode: 'COMPACT' })}
                      className="mt-0.5 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div>
                      <div className="font-bold text-xs text-white">
                        {tr('Compact Mode (กะทัดรัด)', 'Compact Mode', 'Compact Mode (고밀도 컴팩트)')}
                      </div>
                      <div className="text-[11px] text-slate-400 font-sans mt-0.5">
                        {tr(
                          'ปรับลดความสูงแถวและขนาดตัวอักษร พอดีกับหน้าจอแล็ปท็อป/แท็บเล็ต เห็นครบทุก Stage',
                          'Reduced row height and font size to fit laptops/tablets and show all stages at once.',
                          '노트북/태블릿 화면에 맞게 행 높이와 글꼴 크기를 줄여 모든 스테이지를 한눈에 표시합니다.'
                        )}
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="liquid-pill w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-full text-xs transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer active:scale-98 border-none"
              >
                {tr(
                  'บันทึกค่าการตั้งค่าระบบ (SAVE SYSTEM CONFIGURATION)',
                  'SAVE SYSTEM CONFIGURATION',
                  '시스템 설정 저장 (SAVE SYSTEM CONFIGURATION)'
                )}
              </button>
            </form>
      </div>
      )}
    </div>
  );
};

export const LoginView: React.FC<{ onLoginSuccess: (user: User) => void }> = ({ onLoginSuccess }) => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const tr = (th: string, en: string, ko: string) => (isTH ? th : isKO ? ko : en);

  const users = storageService.getUsers();
  const defaultUser = users[0] || storageService.getCurrentUser();
  const [selectedUser, setSelectedUser] = useState<User>(defaultUser);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUser) {
      storageService.setCurrentUser(selectedUser);
      onLoginSuccess(selectedUser);
    }
  };

  const activeUser = selectedUser || defaultUser;

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full liquid-glass-card border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 mx-auto flex items-center justify-center font-bold shadow-[0_0_20px_rgba(6,182,212,0.25)]">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {tr('เข้าสู่ระบบโรงงาน', 'Factory System Sign-in', '공장 시스템 로그인')}
          </h2>
          <p className="text-xs text-slate-400 font-sans">
            {tr(
              'เข้าสู่ระบบควบคุมช็อตแม่พิมพ์ Fin Press & Fin Die',
              'Sign in to Fin Press & Fin Die Shot Control System',
              'Fin Press & Fin Die 타수 관리 시스템 로그인'
            )}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 font-mono">
              {tr(
                'เลือกรหัสพนักงาน (Select Operator / Role)',
                'Select Operator / Role',
                '작업자 / 권한 선택 (Select Operator)'
              )}
            </label>
            <div className="space-y-2">
              {users.map(u => (
                <div
                  key={u.id}
                  onClick={() => setSelectedUser(u)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between text-xs font-mono active:scale-98 ${
                    activeUser?.id === u.id
                      ? 'bg-cyan-950/60 border-cyan-400/60 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                      : 'bg-black/30 border-white/10 text-slate-400 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-100">{u.name}</div>
                    <div className="text-[11px] text-slate-400 font-sans">{u.nameTh}</div>
                    <div className="text-[10px] text-slate-500">{u.department} • ID: {u.employeeId}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.08] text-cyan-300 border border-white/10 font-bold text-[11px]">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="liquid-pill w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-full text-sm transition-all shadow-[0_0_20px_rgba(6,182,212,0.35)] flex items-center justify-center gap-2 cursor-pointer active:scale-98 border-none"
          >
            <UserCheck className="w-4 h-4" />
            <span>
              {tr(
                `เข้าใช้งานในชื่อ ${(activeUser?.name || 'USER').toUpperCase()}`,
                `ENTER APPLICATION AS ${(activeUser?.name || 'USER').toUpperCase()}`,
                `${(activeUser?.name || 'USER').toUpperCase()} 계정으로 입장`
              )}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
