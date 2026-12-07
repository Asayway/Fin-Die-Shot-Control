import React, { useState } from 'react';
import { 
  X, 
  ArrowUp, 
  ArrowDown, 
  Check, 
  RotateCcw, 
  Sliders, 
  Layers, 
  Activity,
  CheckSquare,
  Square
} from 'lucide-react';
import { ProductionLineId, MachineStatus } from '../../types';
import { useLanguage } from '../../i18n';

export interface TvAutoCycleConfig {
  order: ProductionLineId[];
  enabledLines: Record<ProductionLineId, boolean>;
  mode: 'ALL_SEQUENTIAL' | 'CUSTOM_SELECTED' | 'RUNNING_ONLY';
}

export const TV_AUTOCYCLE_STORAGE_KEY = 'findie_tv_autocycle_config_v3';

export const CANONICAL_TV_CYCLE_ORDER: ProductionLineId[] = [
  'E1',
  'E2',
  'E3 SLIT',
  'E3 WL+',
  'E3 New Cor',
  'E4',
  'E5'
];

export const DEFAULT_TV_CYCLE_CONFIG: TvAutoCycleConfig = {
  order: [...CANONICAL_TV_CYCLE_ORDER],
  enabledLines: {
    'E1': true,
    'E2': true,
    'E3 SLIT': true,
    'E3 WL+': true,
    'E3 New Cor': true,
    'E4': true,
    'E5': true
  },
  mode: 'ALL_SEQUENTIAL'
};

export const getSavedAutoCycleConfig = (): TvAutoCycleConfig => {
  try {
    // One-time cleanup of stale v1/v2 configs that could carry stuck RUNNING_ONLY or skipped orders
    if (localStorage.getItem('findie_tv_autocycle_config_v2') !== null) {
      localStorage.removeItem('findie_tv_autocycle_config_v2');
    }
    if (localStorage.getItem('findie_tv_autocycle_config_v1') !== null) {
      localStorage.removeItem('findie_tv_autocycle_config_v1');
    }

    const raw = localStorage.getItem(TV_AUTOCYCLE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.order) && parsed.order.length > 0) {
        const mode: TvAutoCycleConfig['mode'] = parsed.mode || 'ALL_SEQUENTIAL';

        if (mode === 'ALL_SEQUENTIAL') {
          return {
            order: [...CANONICAL_TV_CYCLE_ORDER],
            enabledLines: { ...DEFAULT_TV_CYCLE_CONFIG.enabledLines },
            mode: 'ALL_SEQUENTIAL'
          };
        }

        const sanitizedOrder: ProductionLineId[] = parsed.order.filter((id: string): id is ProductionLineId =>
          CANONICAL_TV_CYCLE_ORDER.includes(id as ProductionLineId)
        );
        CANONICAL_TV_CYCLE_ORDER.forEach(id => {
          if (!sanitizedOrder.includes(id)) {
            sanitizedOrder.push(id);
          }
        });

        const sanitizedEnabled: Record<ProductionLineId, boolean> = {
          'E1': parsed.enabledLines?.['E1'] ?? true,
          'E2': parsed.enabledLines?.['E2'] ?? true,
          'E3 SLIT': parsed.enabledLines?.['E3 SLIT'] ?? parsed.enabledLines?.['E3-1'] ?? true,
          'E3 WL+': parsed.enabledLines?.['E3 WL+'] ?? parsed.enabledLines?.['E3-2'] ?? true,
          'E3 New Cor': parsed.enabledLines?.['E3 New Cor'] ?? parsed.enabledLines?.['E3-3'] ?? true,
          'E4': parsed.enabledLines?.['E4'] ?? true,
          'E5': parsed.enabledLines?.['E5'] ?? true
        };

        return {
          order: sanitizedOrder,
          enabledLines: sanitizedEnabled,
          mode
        };
      }
    }
  } catch (e) {
    console.error('Failed to parse saved auto cycle config', e);
  }
  return {
    order: [...CANONICAL_TV_CYCLE_ORDER],
    enabledLines: { ...DEFAULT_TV_CYCLE_CONFIG.enabledLines },
    mode: 'ALL_SEQUENTIAL'
  };
};

export const saveAutoCycleConfig = (cfg: TvAutoCycleConfig) => {
  try {
    localStorage.setItem(TV_AUTOCYCLE_STORAGE_KEY, JSON.stringify(cfg));
    window.dispatchEvent(new CustomEvent('findie_tv_autocycle_updated', { detail: cfg }));
  } catch (e) {
    console.error('Failed to save auto cycle config', e);
  }
};

export interface TvAutoCycleOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: TvAutoCycleConfig;
  onSaveConfig: (newConfig: TvAutoCycleConfig) => void;
  currentLineId: ProductionLineId;
  getLineMachineStatus: (lineId: ProductionLineId) => MachineStatus;
  getLineLabel: (lineId: ProductionLineId) => string;
  getLineSubTag: (lineId: ProductionLineId) => string;
}

export const TvAutoCycleOrderModal: React.FC<TvAutoCycleOrderModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  currentLineId,
  getLineMachineStatus,
  getLineLabel,
  getLineSubTag
}) => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const tr = (th: string, en: string, ko: string) => (isTH ? th : isKO ? ko : en);

  const [localOrder, setLocalOrder] = useState<ProductionLineId[]>(config.order);
  const [localEnabled, setLocalEnabled] = useState<Record<ProductionLineId, boolean>>(config.enabledLines);
  const [localMode, setLocalMode] = useState<'ALL_SEQUENTIAL' | 'CUSTOM_SELECTED' | 'RUNNING_ONLY'>(config.mode);

  // Sync state whenever modal opens with external config
  React.useEffect(() => {
    if (isOpen) {
      setLocalOrder(config.order);
      setLocalEnabled(config.enabledLines);
      setLocalMode(config.mode);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  // Move item up in order
  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    setLocalOrder(prev => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
    setLocalMode('CUSTOM_SELECTED');
  };

  // Move item down in order
  const handleMoveDown = (index: number) => {
    if (index >= localOrder.length - 1) return;
    setLocalOrder(prev => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
    setLocalMode('CUSTOM_SELECTED');
  };

  // Toggle individual line enable state
  const handleToggleLine = (lineId: ProductionLineId) => {
    setLocalEnabled(prev => ({
      ...prev,
      [lineId]: !prev[lineId]
    }));
    setLocalMode('CUSTOM_SELECTED');
  };

  // Preset: Reset to standard sequential order E1 -> E2 -> E3 SLIT -> E3 WL+ -> E3 New Cor -> E4 -> E5
  const handleResetDefault = () => {
    setLocalOrder(['E1', 'E2', 'E3 SLIT', 'E3 WL+', 'E3 New Cor', 'E4', 'E5']);
    setLocalEnabled({
      'E1': true,
      'E2': true,
      'E3 SLIT': true,
      'E3 WL+': true,
      'E3 New Cor': true,
      'E4': true,
      'E5': true
    });
    setLocalMode('ALL_SEQUENTIAL');
  };

  // Preset: Only running lines
  const handleSetRunningOnly = () => {
    const newEnabled: Record<ProductionLineId, boolean> = {
      'E1': false,
      'E2': false,
      'E3 SLIT': false,
      'E3 WL+': false,
      'E3 New Cor': false,
      'E4': false,
      'E5': false
    };
    localOrder.forEach(l => {
      const st = getLineMachineStatus(l);
      if (st === 'RUNNING' || st === 'SIMULATION_ACTIVE') {
        newEnabled[l] = true;
      }
    });
    setLocalEnabled(newEnabled);
    setLocalMode('RUNNING_ONLY');
  };

  // Select all lines (preserving custom order if reordered, otherwise ALL_SEQUENTIAL)
  const handleSelectAll = () => {
    setLocalEnabled({ ...DEFAULT_TV_CYCLE_CONFIG.enabledLines });
    const isCanonicalOrder =
      localOrder.length === CANONICAL_TV_CYCLE_ORDER.length &&
      localOrder.every((id, idx) => id === CANONICAL_TV_CYCLE_ORDER[idx]);
    setLocalMode(isCanonicalOrder ? 'ALL_SEQUENTIAL' : 'CUSTOM_SELECTED');
  };

  // Deselect all lines
  const handleDeselectAll = () => {
    setLocalEnabled({
      'E1': false,
      'E2': false,
      'E3 SLIT': false,
      'E3 WL+': false,
      'E3 New Cor': false,
      'E4': false,
      'E5': false
    });
    setLocalMode('CUSTOM_SELECTED');
  };

  // Save changes
  const handleSave = () => {
    const finalConfig: TvAutoCycleConfig =
      localMode === 'ALL_SEQUENTIAL'
        ? {
            order: [...CANONICAL_TV_CYCLE_ORDER],
            enabledLines: { ...DEFAULT_TV_CYCLE_CONFIG.enabledLines },
            mode: 'ALL_SEQUENTIAL'
          }
        : {
            order: localOrder,
            enabledLines: localEnabled,
            mode: localMode
          };
    saveAutoCycleConfig(finalConfig);
    onSaveConfig(finalConfig);
    onClose();
  };

  // Compute active preview sequence
  const previewSequence =
    localMode === 'ALL_SEQUENTIAL'
      ? [...CANONICAL_TV_CYCLE_ORDER]
      : localOrder.filter(lineId => {
          if (localMode === 'RUNNING_ONLY') {
            const st = getLineMachineStatus(lineId);
            return st === 'RUNNING' || st === 'SIMULATION_ACTIVE';
          }
          return localEnabled[lineId];
        });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 font-mono animate-fadeIn">
      <div className="liquid-glass-sheet bg-[#090d16]/95 border border-white/20 rounded-2xl text-white max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex-none p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-black/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white flex items-center gap-2">
                <span>
                  {tr(
                    'ตั้งค่าลำดับการสลับไลน์ TV (Auto Cycle Order)',
                    'TV Auto-Cycle Line Sequence Settings',
                    'TV 자동 순환 라인 순서 설정'
                  )}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                {tr(
                  'จัดเรียงลำดับการแสดงผลหน้าจอทีวีตามความต้องการ และเลือกเฉพาะไลน์ที่ต้องการหมุนเวียน',
                  'Customize the TV display rotation order and choose which production lines to cycle.',
                  '원하는 대로 TV 화면 순환 순서를 정렬하고 표시할 생산 라인을 선택하세요.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white bg-white/[0.06] hover:bg-white/[0.15] p-2 rounded-full cursor-pointer transition-all active:scale-95"
            title={tr('ปิดหน้าต่าง', 'Close', '창 닫기')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* Preset Quick Actions */}
          <div className="flex items-center justify-between flex-wrap gap-2 p-2.5 bg-black/40 rounded-xl border border-white/10">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {tr('โหมดลำดับ:', 'Sequence Mode:', '순환 모드:')}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleResetDefault}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                  localMode === 'ALL_SEQUENTIAL'
                    ? 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                    : 'bg-white/[0.04] text-slate-300 hover:text-white border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                {tr('มาตรฐาน (E1 → E5)', 'Standard (E1 → E5)', '기본 순서 (E1 → E5)')}
              </button>
              <button
                type="button"
                onClick={handleSetRunningOnly}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                  localMode === 'RUNNING_ONLY'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300 font-black shadow-[0_0_10px_rgba(52,211,153,0.4)]'
                    : 'bg-white/[0.04] text-slate-300 hover:text-white border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                {tr('เฉพาะกำลังผลิต (Running Only)', 'Running Only', '가동 중 라인만 (Running Only)')}
              </button>
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white/[0.04] text-cyan-300 hover:text-cyan-200 border border-cyan-500/30 hover:bg-cyan-500/10 transition-all cursor-pointer"
              >
                {tr('เลือกทั้งหมด', 'Select All', '전체 선택')}
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white/[0.04] text-slate-400 hover:text-rose-300 border border-white/10 hover:border-rose-500/30 hover:bg-rose-500/10 transition-all cursor-pointer"
              >
                {tr('ล้างทั้งหมด', 'Clear All', '전체 해제')}
              </button>
            </div>
          </div>

          {/* Active Flow Preview Banner */}
          <div className="p-3 bg-cyan-950/30 border border-cyan-500/30 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span>
                  {tr(
                    'ตัวอย่างเส้นทางการหมุนเวียน (Active Rotation Flow):',
                    'Active Rotation Flow Preview:',
                    '활성 순환 경로 미리보기:'
                  )}
                </span>
              </span>
              <span className="text-cyan-400/80 font-bold">
                {tr(
                  `${previewSequence.length} จาก ${localOrder.length} ไลน์`,
                  `${previewSequence.length} of ${localOrder.length} Lines`,
                  `${localOrder.length}개 중 ${previewSequence.length}개 라인`
                )}
              </span>
            </div>

            {previewSequence.length === 0 ? (
              <div className="text-amber-300 text-center py-2 text-[11px] font-bold">
                {tr(
                  '⚠️ ยังไม่ได้เลือกไลน์ใดๆ เลย (กรุณาเลือกอย่างน้อย 1 ไลน์)',
                  '⚠️ No lines selected (please select at least 1 line)',
                  '⚠️ 선택된 라인이 없습니다 (최소 1개 이상 선택하세요)'
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                {previewSequence.map((lineId, idx) => {
                  const isCurrent = lineId === currentLineId;
                  const label = getLineLabel(lineId);
                  return (
                    <React.Fragment key={lineId}>
                      <div className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs flex items-center gap-1.5 whitespace-nowrap border ${
                        isCurrent
                          ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 border-white shadow-[0_0_10px_rgba(6,182,212,0.5)] font-black'
                          : 'bg-black/60 text-slate-200 border-cyan-500/30'
                      }`}>
                        <span className="text-[9px] opacity-75">#{idx + 1}</span>
                        <span>{label}</span>
                        {isCurrent && (
                          <span className="text-[8px] px-1 bg-slate-950 text-cyan-300 rounded">
                            {tr('จอตอนนี้', 'NOW', '현재')}
                          </span>
                        )}
                      </div>
                      {idx < previewSequence.length - 1 && (
                        <span className="text-cyan-400 text-xs font-bold flex-shrink-0">➔</span>
                      )}
                    </React.Fragment>
                  );
                })}
                <span className="text-cyan-400/60 text-[10px] font-bold flex-shrink-0 ml-1">
                  {tr('➔ (วนกลับ)', '➔ (Loop)', '➔ (반복)')}
                </span>
              </div>
            )}
          </div>

          {/* Reorderable Items List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold px-1">
              <span>
                {tr(
                  'ลำดับและสถานะสายการผลิต (คลิก ⬆️ ⬇️ เพื่อปรับลำดับ):',
                  'Production Line Order & Status (Click ⬆️ ⬇️ to reorder):',
                  '생산 라인 순서 및 상태 (⬆️ ⬇️ 클릭으로 순서 조정):'
                )}
              </span>
              <span>{tr('สถานะเครื่องจักร', 'Machine Status', '설비 상태')}</span>
            </div>

            <div className="space-y-1.5">
              {localOrder.map((lineId, index) => {
                const isEnabled = localEnabled[lineId];
                const status = getLineMachineStatus(lineId);
                const isRunning = status === 'RUNNING' || status === 'SIMULATION_ACTIVE';
                const isIdle = status === 'IDLE';
                const label = getLineLabel(lineId);
                const subTag = getLineSubTag(lineId);
                const isCurrent = lineId === currentLineId;

                return (
                  <div
                    key={lineId}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      isEnabled
                        ? 'bg-black/40 border-white/15 hover:border-amber-400/40 text-white'
                        : 'bg-black/20 border-white/5 text-slate-500 opacity-60'
                    }`}
                  >
                    {/* Left: Position & Checkbox & Label */}
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-white/10 text-slate-300 font-mono font-black text-xs flex items-center justify-center flex-shrink-0">
                        {index + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleLine(lineId)}
                        className="flex items-center gap-2 text-left cursor-pointer active:scale-95 group"
                      >
                        {isEnabled ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        )}
                        <span className={`font-bold font-mono text-xs sm:text-sm ${
                          isEnabled ? 'text-white' : 'text-slate-400 line-through'
                        }`}>
                          {label}
                        </span>
                        {subTag && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-slate-300 font-sans font-bold">
                            {subTag}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold">
                            {tr('กำลังแสดงผล', 'Displaying', '표시 중')}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Right: Status badge & Move Controls */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Operational Status Dot & Label */}
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/40 border border-white/10 text-[10px] font-mono">
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                          isRunning
                            ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                            : isIdle
                            ? 'bg-amber-400 shadow-[0_0_4px_#fbbf24]'
                            : 'bg-rose-400 shadow-[0_0_4px_#f87171]'
                        }`} />
                        <span className="text-slate-300 hidden sm:inline">{status}</span>
                      </div>

                      {/* Move Up / Down Buttons */}
                      <div className="flex items-center gap-1 bg-black/60 rounded-lg p-0.5 border border-white/10">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMoveUp(index)}
                          className="p-1 rounded hover:bg-white/15 text-slate-300 hover:text-white disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-all"
                          title={tr('เลื่อนขึ้น', 'Move Up', '위로 이동')}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === localOrder.length - 1}
                          onClick={() => handleMoveDown(index)}
                          className="p-1 rounded hover:bg-white/15 text-slate-300 hover:text-white disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-all"
                          title={tr('เลื่อนลง', 'Move Down', '아래로 이동')}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex-none p-4 sm:p-5 border-t border-white/10 bg-black/40 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetDefault}
            className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-white/[0.06] transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr('คืนค่ามาตรฐาน', 'Reset to Default', '기본값으로 복원')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            >
              {tr('ยกเลิก', 'Cancel', '취소')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="liquid-pill px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>{tr('บันทึกและใช้งานทันที', 'Save & Apply', '저장 및 즉시 적용')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
