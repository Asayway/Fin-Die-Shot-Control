import React, { useState } from 'react';
import { 
  X, 
  Trash2, 
  Sparkles, 
  Plus, 
  RotateCcw, 
  Calendar, 
  Check, 
  AlertTriangle, 
  Layers, 
  User, 
  Hash, 
  Wrench, 
  FileText,
  Clock,
  ShieldCheck,
  Save
} from 'lucide-react';
import { ProductionLineId } from '../../types';
import { PinHistoryEntry, getLineStageConfigs } from '../../views/InteractiveDieLayoutView';
import { storageService } from '../../services/storageService';
import { useLanguage, LanguageCode } from '../../i18n';

export const getLocalizedActionLabel = (
  actionType: PinHistoryEntry['actionType'],
  lang: LanguageCode
): string => {
  const isTH = lang === 'TH';
  const isKO = lang === 'KO';
  switch (actionType) {
    case 'REPLACE_NEW':
      return isTH ? 'เปลี่ยนอะไหล่ใหม่' : isKO ? '신품 교체' : 'Replace New';
    case 'INSTALL_REGROUND':
      return isTH ? 'ใส่อะไหล่เจียรแล้ว' : isKO ? '연마품 장착' : 'Install Re-ground';
    case 'REGRIND':
      return isTH ? 'ส่งเจียรลับคม' : isKO ? '연마 의뢰' : 'Regrind';
    case 'BROKEN':
      return isTH ? 'แจ้งชำรุด / แตกหัก' : isKO ? '파손 / 불량' : 'Broken Alert';
    case 'INSPECT_ADJUST':
      return isTH ? 'ปรับตั้ง / ตรวจสอบ' : isKO ? '점검 / 조정' : 'Inspect / Adjust';
    case 'RETROACTIVE_LOG':
      return isTH ? 'บันทึกประวัติย้อนหลัง' : isKO ? '소급 기록' : 'Retroactive Log';
    case 'SETUP_CHANGE':
      return isTH ? 'ปรับตั้งแม่พิมพ์ยกชุด' : isKO ? '금형 셋업 오버홀' : 'Toolroom Setup Overhaul';
    default:
      return String(actionType);
  }
};

export const MASTER_LOGS_STORAGE_KEY = 'findie_master_history_logs_v2';

export const getLocalDateTimeInputValue = (date: Date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const loadStoredMasterLogs = (): PinHistoryEntry[] => {
  try {
    const raw = storageService.getRawItem(MASTER_LOGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('Error reading stored master logs:', err);
  }
  return [];
};

export const saveStoredMasterLogs = (logs: PinHistoryEntry[]) => {
  const dedupedMap = new Map<string, PinHistoryEntry>();
  logs.forEach(entry => {
    if (entry && entry.id) dedupedMap.set(entry.id, entry);
  });
  const normalized = Array.from(dedupedMap.values());
  const fullPayload = JSON.stringify(normalized);

  if (fullPayload.length < 1_500_000 && storageService.safeSetItem(MASTER_LOGS_STORAGE_KEY, fullPayload)) {
    return;
  }

  // Keep text history intact; prune embedded photos from older entries (> 10 newest)
  const recentPhotoLogs = normalized.map((entry, idx) =>
    idx >= 10 && entry.photoUrl ? { ...entry, photoUrl: undefined } : entry
  );
  if (storageService.safeSetItem(MASTER_LOGS_STORAGE_KEY, JSON.stringify(recentPhotoLogs))) {
    return;
  }

  // Strip all photoUrl from master logs before final save/memory fallback
  const textOnlyLogs = normalized.map(entry =>
    entry.photoUrl ? { ...entry, photoUrl: undefined } : entry
  );
  storageService.safeSetItem(
    MASTER_LOGS_STORAGE_KEY,
    JSON.stringify(textOnlyLogs.slice(0, 500))
  );
};

// Generate realistic factory baseline maintenance logs
export const generateStandardMasterHistory = (
  targetScope: ProductionLineId | 'ALL' = 'ALL',
  language: LanguageCode = 'TH'
): PinHistoryEntry[] => {
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const lines: ProductionLineId[] = targetScope === 'ALL'
    ? ['E1', 'E2', 'E3 SLIT', 'E3 WL+', 'E3 New Cor', 'E4', 'E5']
    : [targetScope];

  const technicians = isTH
    ? ['ช่างสมชาย (Toolroom Lead)', 'ช่างวิชัย (Die Specialist)', 'ช่างประเสริฐ (Maintenance Tech)', 'ช่างกิตติศักดิ์ (Senior Tech)', 'ช่างสุรชัย (Press Specialist)']
    : isKO
    ? ['김철수 (Toolroom Lead)', '이영호 (Die Specialist)', '박민준 (Maintenance Tech)', '정성우 (Senior Tech)', '최지훈 (Press Specialist)']
    : ['Somchai (Toolroom Lead)', 'Wichai (Die Specialist)', 'Prasert (Maintenance Tech)', 'Kittisak (Senior Tech)', 'Surachai (Press Specialist)'];
  const generatedLogs: PinHistoryEntry[] = [];
  const now = new Date();

  lines.forEach((lineId, lineIdx) => {
    const stages = getLineStageConfigs(lineId);
    if (!stages || stages.length === 0) return;

    // Stage 1: Draw / Piercing - Replace Pins
    const s1 = stages[0];
    const date1 = new Date(now.getTime() - (lineIdx * 48 + 4) * 3600 * 1000);
    generatedLogs.push({
      id: `SET-LOG-${lineId}-01`,
      dateTime: date1.toISOString().slice(0, 16).replace('T', ' '),
      lineId,
      stageId: s1.stageId,
      stageName: s1.stageName,
      pinCode: 'P01',
      partName: `${s1.shortName} Punch Pin`,
      actionType: 'REPLACE_NEW',
      actionLabelTh: getLocalizedActionLabel('REPLACE_NEW', language),
      machineShot: 1250000 + lineIdx * 150000,
      pinShot: 350000,
      technician: technicians[lineIdx % technicians.length],
      remarks: isTH
        ? 'เปลี่ยนอะไหล่ใหม่ตามรอบอายุการใช้งาน (Preventive Maintenance Schedule)'
        : isKO
        ? '수명 주기에 따른 신품 부품 정기 교체 (Preventive Maintenance Schedule)'
        : 'Replaced with new part per preventive maintenance schedule'
    });

    // Stage 2: Slit or Second Stage - Regrind Blade
    if (stages.length > 1) {
      const s2 = stages[1];
      const date2 = new Date(now.getTime() - (lineIdx * 36 + 18) * 3600 * 1000);
      generatedLogs.push({
        id: `SET-LOG-${lineId}-02`,
        dateTime: date2.toISOString().slice(0, 16).replace('T', ' '),
        lineId,
        stageId: s2.stageId,
        stageName: s2.stageName,
        pinCode: 'B01',
        partName: `${s2.shortName} Die / Blade`,
        actionType: 'REGRIND',
        actionLabelTh: getLocalizedActionLabel('REGRIND', language),
        machineShot: 1180000 + lineIdx * 120000,
        pinShot: 180000,
        technician: technicians[(lineIdx + 1) % technicians.length],
        regrindDepthMm: 0.20,
        shimThicknessMm: 0.20,
        remarks: isTH
          ? 'เจียรลับคมรอบมาตรฐาน (Standard Regrind) รองแผ่นชิม 0.20mm'
          : isKO
          ? '표준 주기 재연마 작업 완료 (심 0.20mm 보정)'
          : 'Standard regrind cycle completed with 0.20mm shim compensation'
      });
    }

    // Stage 3: Forming or Middle Stage - Broken Chipped Replacement
    if (stages.length > 2) {
      const s3 = stages[2];
      const date3 = new Date(now.getTime() - (lineIdx * 24 + 30) * 3600 * 1000);
      generatedLogs.push({
        id: `SET-LOG-${lineId}-03`,
        dateTime: date3.toISOString().slice(0, 16).replace('T', ' '),
        lineId,
        stageId: s3.stageId,
        stageName: s3.stageName,
        pinCode: 'F01',
        partName: `${s3.shortName} Forming Die`,
        actionType: 'BROKEN',
        actionLabelTh: getLocalizedActionLabel('BROKEN', language),
        machineShot: 950000 + lineIdx * 90000,
        pinShot: 140000,
        technician: technicians[(lineIdx + 2) % technicians.length],
        remarks: isTH
          ? 'ตรวจพบรอยบิ่นขอบชิ้นงาน (Chipping observed on fin collar) ถอดเปลี่ยนอะไหล่สำรอง'
          : isKO
          ? '제품 끝단 치핑(Chipping) 발견으로 예비 부품 긴급 교체 완료'
          : 'Chipping observed on fin collar; replaced with spare part'
      });
    }

    // Stage 4: Cut off or Last Stage - Setup Change Overhaul
    if (stages.length > 3) {
      const sLast = stages[stages.length - 1];
      const date4 = new Date(now.getTime() - (lineIdx * 12 + 60) * 3600 * 1000);
      generatedLogs.push({
        id: `SET-LOG-${lineId}-04`,
        dateTime: date4.toISOString().slice(0, 16).replace('T', ' '),
        lineId,
        stageId: sLast.stageId,
        stageName: sLast.stageName,
        pinCode: 'ALL',
        partName: `${sLast.shortName} Full Assembly`,
        actionType: 'SETUP_CHANGE',
        actionLabelTh: getLocalizedActionLabel('SETUP_CHANGE', language),
        machineShot: 800000 + lineIdx * 80000,
        pinShot: 250000,
        technician: technicians[(lineIdx + 3) % technicians.length],
        remarks: isTH
          ? 'ตรวจสอบระยะประกบ Alignment และโอเวอร์ฮอลล์ประจำไตรมาส (Quarterly Overhaul)'
          : isKO
          ? '분기별 정기 오버홀 및 금형 얼라인먼트(Alignment) 점검 완료'
          : 'Alignment verification and quarterly die overhaul completed'
      });
    }
  });

  return generatedLogs;
};

// =========================================================================
// 1. CLEAR MASTER LOG MODAL (ล้างประวัติ)
// =========================================================================
interface ClearModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLineId: ProductionLineId;
  onConfirmClear: (scope: 'CURRENT_LINE' | 'ALL_LINES', clearSystemReplacements: boolean) => void;
}

export const MasterLogClearModal: React.FC<ClearModalProps> = ({
  isOpen,
  onClose,
  selectedLineId,
  onConfirmClear
}) => {
  const { language } = useLanguage();
  const [scope, setScope] = useState<'CURRENT_LINE' | 'ALL_LINES'>('CURRENT_LINE');
  const [clearSystemReplacements, setClearSystemReplacements] = useState(false);

  if (!isOpen) return null;

  const isTH = language === 'TH';
  const isKO = language === 'KO';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 font-mono animate-fadeIn">
      <div className="liquid-glass-sheet bg-[#090d16]/95 border border-rose-500/30 rounded-2xl text-white max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)]">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {isTH ? 'ล้างประวัติ Master Log' : isKO ? '마스터 이력 초기화' : 'Clear Master Log History'}
              </h2>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                {isTH
                  ? 'เลือกขอบเขตข้อมูลประวัติการซ่อมบำรุงและเปลี่ยนอะไหล่ที่ต้องการล้าง'
                  : isKO
                  ? '초기화할 유지보수 및 부품 교체 이력 범위를 선택하세요'
                  : 'Select the scope of maintenance and replacement logs to clear'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Banner */}
        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="font-sans leading-relaxed">
            {isTH ? (
              <>
                <b>คำเตือน:</b> การล้างประวัติจะไม่สามารถกู้คืนได้ ประวัติการเปลี่ยนอะไหล่และงานเจียรลับคมของชิ้นส่วนจะถูกล้างเป็น 0 รายการ
              </>
            ) : isKO ? (
              <>
                <b>경고:</b> 이력을 초기화하면 복구할 수 없으며, 모든 부품 교체 및 연마 기록이 0건으로 재설정됩니다.
              </>
            ) : (
              <>
                <b>Warning:</b> Clearing history cannot be undone. Part replacement and regrind history records will be reset to 0 entries.
              </>
            )}
          </div>
        </div>

        {/* Scope Selection */}
        <div className="space-y-2.5">
          <label className="text-xs font-bold text-slate-300 block">
            {isTH ? 'เลือกขอบเขตที่ต้องการล้าง:' : isKO ? '초기화 범위 선택:' : 'Select clear scope:'}
          </label>

          <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
            scope === 'CURRENT_LINE'
              ? 'bg-rose-950/30 border-rose-500/60 text-white shadow-sm'
              : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
          }`}>
            <input
              type="radio"
              name="clearScope"
              checked={scope === 'CURRENT_LINE'}
              onChange={() => setScope('CURRENT_LINE')}
              className="mt-0.5 text-rose-500 focus:ring-rose-500"
            />
            <div>
              <span className="font-bold text-xs">
                {isTH
                  ? `ล้างเฉพาะไลน์ปัจจุบัน (Line ${selectedLineId})`
                  : isKO
                  ? `현재 라인만 초기화 (Line ${selectedLineId})`
                  : `Clear Current Line Only (Line ${selectedLineId})`}
              </span>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                {isTH
                  ? `ล้างประวัติการเปลี่ยน/ซ่อมบำรุงเฉพาะชิ้นส่วนในแม่พิมพ์สายการผลิต ${selectedLineId} เท่านั้น`
                  : isKO
                  ? `${selectedLineId} 생산 라인 금형 부품의 교체/유지보수 이력만 삭제합니다`
                  : `Clear replacement and maintenance logs only for production line ${selectedLineId}`}
              </p>
            </div>
          </label>

          <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
            scope === 'ALL_LINES'
              ? 'bg-rose-950/40 border-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.25)]'
              : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
          }`}>
            <input
              type="radio"
              name="clearScope"
              checked={scope === 'ALL_LINES'}
              onChange={() => setScope('ALL_LINES')}
              className="mt-0.5 text-rose-500 focus:ring-rose-500"
            />
            <div>
              <span className="font-bold text-xs text-rose-300">
                {isTH
                  ? 'ล้างประวัติทุกไลน์ทั้งหมด (All Lines E1 - E5)'
                  : isKO
                  ? '전체 라인 이력 초기화 (All Lines E1 - E5)'
                  : 'Clear All Lines (All Lines E1 - E5)'}
              </span>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                {isTH
                  ? 'รีเซ็ตและล้างประวัติ Master Log ของทุกสายการผลิตในโรงงานให้ว่างเปล่า 0 รายการ'
                  : isKO
                  ? '공장 내 모든 생산 라인의 마스터 이력을 0건으로 초기화합니다'
                  : 'Reset and clear Master Log records across all production lines'}
              </p>
            </div>
          </label>
        </div>

        {/* Option: Clear central records */}
        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-black/40 border border-white/10 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={clearSystemReplacements}
            onChange={e => setClearSystemReplacements(e.target.checked)}
            className="rounded text-rose-500 focus:ring-rose-500"
          />
          <span className="text-slate-300 font-sans">
            {isTH
              ? 'ล้างประวัติการเปลี่ยนอะไหล่ในฐานข้อมูลระบบกลาง (System Replacement History) ด้วย'
              : isKO
              ? '시스템 중앙 교체 이력(System Replacement History)도 함께 초기화'
              : 'Also clear records in central System Replacement History'}
          </span>
        </label>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white rounded-xl hover:bg-white/[0.08] transition-all cursor-pointer"
          >
            {isTH ? 'ยกเลิก' : isKO ? '취소' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmClear(scope, clearSystemReplacements);
              onClose();
            }}
            className="px-5 py-2 text-xs font-black bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-[0_0_15px_rgba(244,63,94,0.5)] flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {isTH ? 'ยืนยันการล้างประวัติ' : isKO ? '이력 초기화 확인' : 'Confirm Clear Logs'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 2. SET MASTER LOG MODAL (Set ประวัติ / Seed / Add Manual Log)
// =========================================================================
interface SetModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLineId: ProductionLineId;
  onApplySeed: (logs: PinHistoryEntry[], scope: ProductionLineId | 'ALL') => void;
  onAddManualLog: (log: PinHistoryEntry) => void;
}

export const MasterLogSetModal: React.FC<SetModalProps> = ({
  isOpen,
  onClose,
  selectedLineId,
  onApplySeed,
  onAddManualLog
}) => {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'SEED' | 'MANUAL'>('SEED');

  // Seed tab state
  const [seedScope, setSeedScope] = useState<ProductionLineId | 'ALL'>('ALL');
  const [seedType, setSeedType] = useState<'STANDARD' | 'REGRIND_FOCUS' | 'DEFECT_FOCUS'>('STANDARD');

  // Manual entry tab state
  const [manualLineId, setManualLineId] = useState<ProductionLineId>(selectedLineId);
  const stages = getLineStageConfigs(manualLineId);
  const [manualStageId, setManualStageId] = useState<string>(stages[0]?.stageId || '');
  const [manualPinCode, setManualPinCode] = useState<string>('P01');
  const [manualPartName, setManualPartName] = useState<string>(stages[0]?.shortName ? `${stages[0]?.shortName} Punch` : 'Punch Pin');
  const [manualAction, setManualAction] = useState<PinHistoryEntry['actionType']>('REPLACE_NEW');
  const [manualMachineShot, setManualMachineShot] = useState<number>(1500000);
  const [manualPinShot, setManualPinShot] = useState<number>(350000);
  const [manualTechnician, setManualTechnician] = useState<string>('Somchai (Toolroom Lead)');
  const [manualRemarks, setManualRemarks] = useState<string>('Preventive Maintenance Schedule');
  const [manualDateTime, setManualDateTime] = useState<string>(() => getLocalDateTimeInputValue());
  const [manualRegrindDepth, setManualRegrindDepth] = useState<number>(0.20);
  const [manualShim, setManualShim] = useState<number>(0.20);

  const isTH = language === 'TH';
  const isKO = language === 'KO';

  // Update part name when stage changes
  const handleStageChange = (stageId: string) => {
    setManualStageId(stageId);
    const found = stages.find(s => s.stageId === stageId);
    if (found) {
      setManualPartName(`${found.shortName} Die/Punch`);
    }
  };

  if (!isOpen) return null;

  const handleExecuteSeed = () => {
    let generated = generateStandardMasterHistory(seedScope, language);
    if (seedType === 'REGRIND_FOCUS') {
      generated = generated.map(g => ({
        ...g,
        actionType: 'REGRIND',
        actionLabelTh: getLocalizedActionLabel('REGRIND', language),
        regrindDepthMm: 0.20,
        shimThicknessMm: 0.20,
        remarks: isTH
          ? 'เจียรลับคมใบมีดและคมตัดตามรอบ (Standard Regrind Cycle)'
          : isKO
          ? '블레이드 및 절단날 정기 재연마 작업 완료 (Standard Regrind Cycle)'
          : 'Blade & cutting edge regrind completed (Standard Regrind Cycle)'
      }));
    } else if (seedType === 'DEFECT_FOCUS') {
      generated = generated.map(g => ({
        ...g,
        actionType: 'BROKEN',
        actionLabelTh: getLocalizedActionLabel('BROKEN', language),
        remarks: isTH
          ? 'ตรวจพบบิ่นแตกร้าวระหว่างผลิต เปลี่ยนอะไหล่เร่งด่วน (Emergency Replacement)'
          : isKO
          ? '생산 중 파손/크랙 감지로 인한 긴급 교체 (Emergency Replacement)'
          : 'Chipping/cracking detected during run; emergency replacement completed'
      }));
    }
    onApplySeed(generated, seedScope);
    onClose();
  };

  const handleExecuteManual = (e: React.FormEvent) => {
    e.preventDefault();
    const actionLabelTh = getLocalizedActionLabel(manualAction, language);
    const stageObj = stages.find(s => s.stageId === manualStageId);

    const newLog: PinHistoryEntry = {
      id: `MANUAL-LOG-${Date.now()}`,
      dateTime: manualDateTime.replace('T', ' '),
      lineId: manualLineId,
      stageId: manualStageId,
      stageName: stageObj?.stageName || manualStageId,
      partCode: stageObj?.partCode,
      pinCode: manualPinCode.trim() || 'ALL',
      partName: manualPartName.trim() || 'Part Die',
      actionType: manualAction,
      actionLabelTh,
      machineShot: Number(manualMachineShot) || 0,
      pinShot: Number(manualPinShot) || 0,
      technician: manualTechnician.trim() || 'Technician',
      regrindDepthMm: manualAction === 'REGRIND' ? Number(manualRegrindDepth) : undefined,
      shimThicknessMm: manualAction === 'REGRIND' ? Number(manualShim) : undefined,
      shotCaptureMode: 'MANUAL',
      isRetroactive: manualAction === 'RETROACTIVE_LOG',
      remarks: manualRemarks.trim() || '-'
    };

    onAddManualLog(newLog);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 font-mono animate-fadeIn">
      <div className="liquid-glass-sheet bg-[#090d16]/95 border border-cyan-500/40 rounded-2xl text-white max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex-none p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-black/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.3)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                {isTH ? 'Set ประวัติของ Master Log' : isKO ? '마스터 이력 설정 및 등록' : 'Configure & Add Master Log'}
              </h2>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                {isTH
                  ? 'กำหนดชุดประวัติเริ่มต้น (Seed Data) หรือเพิ่มรายการประวัติย้อนหลังด้วยตนเอง'
                  : isKO
                  ? '표준 초기 이력 데이터를 생성하거나 수동 이력을 직접 등록합니다'
                  : 'Generate factory baseline seed data or manually record a maintenance log'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle */}
        <div className="flex-none px-4 pt-3 border-b border-white/10 bg-black/20 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('SEED')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === 'SEED'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-950/40 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isTH ? 'Set ประวัติมาตรฐาน (Seed Logs)' : isKO ? '표준 이력 생성 (Seed)' : 'Seed Factory Logs'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('MANUAL')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === 'MANUAL'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-950/40 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {isTH ? '+ บันทึกประวัติย้อนหลัง (Manual)' : isKO ? '+ 수동 이력 등록 (Manual)' : '+ Add Manual Log'}
            </span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 text-xs">
          {activeTab === 'SEED' ? (
            <div className="space-y-4">
              <div className="p-3 bg-cyan-950/30 border border-cyan-500/30 rounded-xl space-y-1 text-slate-300 font-sans">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5 font-mono">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>
                    {isTH
                      ? 'ระบบจำลองประวัติมาตรฐานโรงงาน (Standard Baseline Generator)'
                      : isKO
                      ? '공장 표준 기준 이력 생성기 (Standard Baseline Generator)'
                      : 'Standard Factory Baseline Log Generator'}
                  </span>
                </span>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                  {isTH
                    ? 'ระบบจะสร้างชุดข้อมูลประวัติการซ่อมบำรุงที่สมจริง ครอบคลุมทั้งงานเปลี่ยนใหม่ (Replace), เจียรลับคม (Regrind), และแจ้งชำรุด (Broken) พร้อมยอดช็อต วันที่ และชื่อช่างผู้บันทึกอย่างสมบูรณ์'
                    : isKO
                    ? '신품 교체, 연마, 파손 알림을 포함한 표준 유지보수 이력 데이터를 타수, 일시, 작업자와 함께 생성합니다.'
                    : 'Generates realistic factory maintenance logs covering Replace, Regrind, and Broken events with shot counts, timestamps, and technicians.'}
                </p>
              </div>

              {/* Scope Selection */}
              <div className="space-y-2">
                <label className="font-bold text-slate-300 block">
                  {isTH ? 'เลือกสายการผลิตที่ต้องการ Set ประวัติ:' : isKO ? '이력을 설정할 라인 선택:' : 'Select target production line:'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSeedScope(selectedLineId)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      seedScope === selectedLineId
                        ? 'bg-cyan-950/40 border-cyan-400 text-white font-bold shadow-sm'
                        : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs">{isTH ? 'เฉพาะไลน์ปัจจุบัน' : isKO ? '현재 라인만' : 'Current Line Only'}</div>
                    <div className="text-sm font-black text-cyan-300 mt-0.5">Line {selectedLineId}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSeedScope('ALL')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      seedScope === 'ALL'
                        ? 'bg-cyan-950/40 border-cyan-400 text-white font-bold shadow-sm'
                        : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs">{isTH ? 'ทุกไลน์พร้อมกัน' : isKO ? '모든 라인 일괄' : 'All Lines'}</div>
                    <div className="text-sm font-black text-amber-300 mt-0.5">All Lines (E1 - E5)</div>
                  </button>
                </div>
              </div>

              {/* Preset Style */}
              <div className="space-y-2">
                <label className="font-bold text-slate-300 block">
                  {isTH ? 'เลือกรูปแบบชุดประวัติ:' : isKO ? '이력 프리셋 유형 선택:' : 'Select log preset type:'}
                </label>
                <div className="space-y-2">
                  <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    seedType === 'STANDARD'
                      ? 'bg-cyan-950/40 border-cyan-400 text-white shadow-sm'
                      : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}>
                    <input
                      type="radio"
                      name="seedType"
                      checked={seedType === 'STANDARD'}
                      onChange={() => setSeedType('STANDARD')}
                      className="mt-0.5 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div>
                      <span className="font-bold text-xs text-slate-200">
                        {isTH ? 'ชุดประวัติมาตรฐานโรงงาน (Standard Mix)' : isKO ? '공장 표준 혼합 이력 (Standard Mix)' : 'Factory Standard Mix'}
                      </span>
                      <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                        {isTH
                          ? 'ผสมผสานงานเปลี่ยนอะไหล่ใหม่ (Replace), ส่งเจียรลับคม (Regrind) และการตรวจเช็ค Alignment ครบทุก Stage'
                          : isKO
                          ? '신품 교체, 연마 및 전 공정 얼라인먼트 점검 기록을 균형 있게 생성합니다'
                          : 'Balanced mix of replacements, regrinds, and alignment inspections across stages'}
                      </p>
                    </div>
                  </label>

                  <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    seedType === 'REGRIND_FOCUS'
                      ? 'bg-cyan-950/40 border-cyan-400 text-white shadow-sm'
                      : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}>
                    <input
                      type="radio"
                      name="seedType"
                      checked={seedType === 'REGRIND_FOCUS'}
                      onChange={() => setSeedType('REGRIND_FOCUS')}
                      className="mt-0.5 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div>
                      <span className="font-bold text-xs text-cyan-300">
                        {isTH ? 'ชุดประวัติเน้นงานเจียรลับคม (Regrind Focus)' : isKO ? '연마 작업 중심 이력 (Regrind Focus)' : 'Regrind & Sharpening Focus'}
                      </span>
                      <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                        {isTH
                          ? 'เน้นบันทึกงานเจียรลับคมของใบมีด Slit และคมตัด พร้อมระบุค่าความลึก (Depth) และแผ่นชิม (Shim)'
                          : isKO
                          ? '슬릿 블레이드 연마 깊이(Depth) 및 심(Shim) 데이터 중심 기록을 생성합니다'
                          : 'Focuses on blade & cutting edge regrind logs with depth and shim specs'}
                      </p>
                    </div>
                  </label>

                  <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    seedType === 'DEFECT_FOCUS'
                      ? 'bg-cyan-950/40 border-cyan-400 text-white shadow-sm'
                      : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}>
                    <input
                      type="radio"
                      name="seedType"
                      checked={seedType === 'DEFECT_FOCUS'}
                      onChange={() => setSeedType('DEFECT_FOCUS')}
                      className="mt-0.5 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div>
                      <span className="font-bold text-xs text-rose-300">
                        {isTH ? 'ชุดประวัติงานชำรุดและการเปลี่ยนเร่งด่วน (Defect Focus)' : isKO ? '파손 및 긴급 교체 이력 (Defect Focus)' : 'Defect & Incident Focus'}
                      </span>
                      <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                        {isTH
                          ? 'จำลองกรณีเข็มหัก บิ่น แตก เพื่อทดสอบระบบการแจ้งเตือนชิ้นส่วนชำรุดและการเปลี่ยนอะไหล่เร่งด่วน'
                          : isKO
                          ? '펀치 파손 및 긴급 교체 시나리오 이력을 생성하여 경보 흐름을 테스트합니다'
                          : 'Simulates broken/chipped punches to validate emergency alerts and replacements'}
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleExecuteManual} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                {/* Line */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'สายการผลิต (Line):' : isKO ? '생산 라인 (Line):' : 'Production Line:'}
                  </label>
                  <select
                    value={manualLineId}
                    onChange={e => {
                      const newLine = e.target.value as ProductionLineId;
                      setManualLineId(newLine);
                      const newStages = getLineStageConfigs(newLine);
                      if (newStages[0]) {
                        setManualStageId(newStages[0].stageId);
                        setManualPartName(`${newStages[0].shortName} Punch`);
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-cyan-300"
                  >
                    {(['E1', 'E2', 'E3 SLIT', 'E3 WL+', 'E3 New Cor', 'E4', 'E5'] as ProductionLineId[]).map(l => (
                      <option key={l} value={l}>LINE {l}</option>
                    ))}
                  </select>
                </div>

                {/* Stage */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'Stage แม่พิมพ์:' : isKO ? '금형 스테이지:' : 'Die Stage:'}
                  </label>
                  <select
                    value={manualStageId}
                    onChange={e => handleStageChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100"
                  >
                    {stages.map(s => (
                      <option key={s.stageId} value={s.stageId}>{s.shortName} ({s.stageName})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Pin / Position Code */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'ตำแหน่ง (Position / Block):' : isKO ? '위치 / 블록 코드:' : 'Position / Block:'}
                  </label>
                  <input
                    type="text"
                    value={manualPinCode}
                    onChange={e => setManualPinCode(e.target.value)}
                    placeholder="P01, B01, ALL"
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100"
                  />
                </div>

                {/* Part Name */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'ชื่อชิ้นส่วน (Part Name):' : isKO ? '부품명 (Part Name):' : 'Part Name:'}
                  </label>
                  <input
                    type="text"
                    value={manualPartName}
                    onChange={e => setManualPartName(e.target.value)}
                    placeholder="Punch Pin Ø7"
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Action Type */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'ประเภทงาน (Action):' : isKO ? '작업 유형 (Action):' : 'Action Type:'}
                  </label>
                  <select
                    value={manualAction}
                    onChange={e => setManualAction(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-amber-300"
                  >
                    <option value="REPLACE_NEW">{getLocalizedActionLabel('REPLACE_NEW', language)}</option>
                    <option value="INSTALL_REGROUND">{getLocalizedActionLabel('INSTALL_REGROUND', language)}</option>
                    <option value="REGRIND">{getLocalizedActionLabel('REGRIND', language)}</option>
                    <option value="BROKEN">{getLocalizedActionLabel('BROKEN', language)}</option>
                    <option value="INSPECT_ADJUST">{getLocalizedActionLabel('INSPECT_ADJUST', language)}</option>
                    <option value="RETROACTIVE_LOG">{getLocalizedActionLabel('RETROACTIVE_LOG', language)}</option>
                    <option value="SETUP_CHANGE">{getLocalizedActionLabel('SETUP_CHANGE', language)}</option>
                  </select>
                </div>

                {/* Date & Time */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'วัน-เวลา (Date & Time):' : isKO ? '작업 일시:' : 'Date & Time:'}
                  </label>
                  <input
                    type="datetime-local"
                    value={manualDateTime}
                    onChange={e => setManualDateTime(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100 [color-scheme:dark]"
                  />
                </div>
              </div>

              {/* Machine Shot & Pin Shot */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'Shot เครื่องสะสม:' : isKO ? '설비 누적 타수:' : 'Machine Shot:'}
                  </label>
                  <input
                    type="number"
                    value={manualMachineShot}
                    onChange={e => setManualMachineShot(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-cyan-300"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isTH ? 'Shot ใช้งานของชิ้นส่วน:' : isKO ? '부품 사용 타수:' : 'Part Used Shot:'}
                  </label>
                  <input
                    type="number"
                    value={manualPinShot}
                    onChange={e => setManualPinShot(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-emerald-400"
                  />
                </div>
              </div>

              {/* Regrind Details if Regrind */}
              {manualAction === 'REGRIND' && (
                <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-amber-300 block mb-1">
                      {isTH ? 'ความลึกที่เจียร (Depth mm):' : isKO ? '연마 깊이 (Depth mm):' : 'Grind Depth (mm):'}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={manualRegrindDepth}
                      onChange={e => setManualRegrindDepth(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-1.5 text-xs font-mono text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-amber-300 block mb-1">
                      {isTH ? 'ความหนาแผ่นชิม (Shim mm):' : isKO ? '심 두께 (Shim mm):' : 'Shim Thickness (mm):'}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={manualShim}
                      onChange={e => setManualShim(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-1.5 text-xs font-mono text-slate-100"
                    />
                  </div>
                </div>
              )}

              {/* Technician */}
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  {isTH ? 'ช่างผู้บันทึก (Technician):' : isKO ? '작업자 (Technician):' : 'Technician:'}
                </label>
                <input
                  type="text"
                  value={manualTechnician}
                  onChange={e => setManualTechnician(e.target.value)}
                  placeholder={isTH ? 'ระบุชื่อช่าง...' : isKO ? '작업자 이름 입력...' : 'Technician name...'}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100"
                />
              </div>

              {/* Remarks */}
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  {isTH ? 'สาเหตุ / หมายเหตุ (Remarks):' : isKO ? '사유 / 비고 (Remarks):' : 'Reason / Remarks:'}
                </label>
                <input
                  type="text"
                  value={manualRemarks}
                  onChange={e => setManualRemarks(e.target.value)}
                  placeholder={isTH ? 'ระบุสาเหตุการเปลี่ยนหรือผลการตรวจสอบ' : isKO ? '교체 사유 또는 점검 내용 입력' : 'Enter reason or inspection note'}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-white rounded-xl hover:bg-white/[0.08] transition-all cursor-pointer"
                >
                  {isTH ? 'ยกเลิก' : isKO ? '취소' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-black bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-xl border-2 border-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center gap-2 cursor-pointer active:scale-95 transition-all"
                >
                  <Save className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {isTH ? 'บันทึกประวัติ Master Log' : isKO ? '마스터 이력 저장' : 'Save Master Log Entry'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer (for SEED tab) */}
        {activeTab === 'SEED' && (
          <div className="flex-none p-4 sm:p-5 border-t border-white/10 bg-black/40 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400 font-sans">
              {isTH
                ? `พร้อม Set ข้อมูล ${seedScope === 'ALL' ? 'ทุกไลน์ (E1 - E5)' : `ไลน์ ${seedScope}`} ทันที`
                : isKO
                ? `${seedScope === 'ALL' ? '전체 라인 (E1 - E5)' : `라인 ${seedScope}`} 데이터 생성 준비 완료`
                : `Ready to seed ${seedScope === 'ALL' ? 'All Lines (E1 - E5)' : `Line ${seedScope}`}`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white rounded-xl hover:bg-white/[0.08] transition-all cursor-pointer"
              >
                {isTH ? 'ยกเลิก' : isKO ? '취소' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleExecuteSeed}
                className="px-5 py-2.5 text-xs font-black bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-xl border-2 border-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {isTH ? 'บันทึกและ Set ประวัติทันที' : isKO ? '저장 및 이력 생성' : 'Save & Seed Logs'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================================
// 3. DELETE SINGLE LOG MODAL (ลบรายการเดี่ยว)
// =========================================================================
interface DeleteSingleModalProps {
  log: PinHistoryEntry | null;
  onClose: () => void;
  onConfirmDelete: (logId: string) => void;
}

export const MasterLogDeleteModal: React.FC<DeleteSingleModalProps> = ({
  log,
  onClose,
  onConfirmDelete
}) => {
  const { language } = useLanguage();
  if (!log) return null;

  const isTH = language === 'TH';
  const isKO = language === 'KO';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 font-mono animate-fadeIn">
      <div className="liquid-glass-sheet bg-[#090d16]/95 border border-rose-500/40 rounded-2xl text-white max-w-md w-full p-5 shadow-2xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <Trash2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              {isTH ? 'ยืนยันการลบรายการประวัติ' : isKO ? '이력 항목 삭제 확인' : 'Confirm Delete Log Entry'}
            </h3>
            <p className="text-[11px] text-slate-400 font-sans">
              {isTH
                ? 'รายการนี้จะถูกลบออกจาก Master Log อย่างถาวร'
                : isKO
                ? '선택한 항목이 마스터 이력에서 영구 삭제됩니다'
                : 'This record will be permanently removed from Master Log'}
            </p>
          </div>
        </div>

        <div className="p-3 bg-black/40 border border-white/10 rounded-xl text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">{isTH ? 'วัน-เวลา:' : isKO ? '일시:' : 'Date & Time:'}</span>
            <span className="font-bold text-slate-200">{log.dateTime}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{isTH ? 'Line & Stage:' : isKO ? '라인 & 스테이지:' : 'Line & Stage:'}</span>
            <span className="font-bold text-cyan-300">Line {log.lineId} - {log.stageName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{isTH ? 'ตำแหน่ง / ชิ้นส่วน:' : isKO ? '위치 / 부품:' : 'Position / Part:'}</span>
            <span className="font-bold text-slate-200">{log.pinCode} ({log.partName})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{isTH ? 'ประเภทงาน:' : isKO ? '작업 유형:' : 'Action:'}</span>
            <span className="font-bold text-amber-300">{getLocalizedActionLabel(log.actionType, language)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{isTH ? 'ช่างผู้บันทึก:' : isKO ? '작업자:' : 'Technician:'}</span>
            <span className="text-slate-300">{log.technician}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-bold text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-all cursor-pointer"
          >
            {isTH ? 'ยกเลิก' : isKO ? '취소' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmDelete(log.id);
              onClose();
            }}
            className="px-4 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-600/30 flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isTH ? 'ลบรายการนี้' : isKO ? '항목 삭제' : 'Delete Entry'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
