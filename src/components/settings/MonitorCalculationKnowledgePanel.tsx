import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  SlidersHorizontal,
  ArrowRight,
  AlertTriangle,
  Info,
  Radio
} from 'lucide-react';
import {
  LineLiveMonitoringData,
  PartLiveTrackingItem,
  ProductionLineId,
  SystemSettings
} from '../../types';
import { storageService } from '../../services/storageService';
import {
  calculatePartMetrics,
  determineLifeStatus,
  findMatchingLifeStandard,
  formatShots
} from '../../services/calculationService';
import { useLanguage } from '../../i18n';

const LINES_LIST: ProductionLineId[] = [
  'E1',
  'E2',
  'E3 SLIT',
  'E3 WL+',
  'E3 New Cor',
  'E4',
  'E5'
];

interface MonitorCalculationKnowledgePanelProps {
  settings: SystemSettings;
}

interface SandboxValues {
  dailyShot: number;
  usedShot: number;
  lifeLimit: number;
  installQty: number;
  lineStockQty: number;
  totalStockQty: number;
}

export const MonitorCalculationKnowledgePanel: React.FC<MonitorCalculationKnowledgePanelProps> = ({
  settings
}) => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const tr = (th: string, en: string, ko: string) => (isTH ? th : isKO ? ko : en);

  const [selectedLineId, setSelectedLineId] = useState<ProductionLineId>('E1');
  const [selectedPartCode, setSelectedPartCode] = useState<string>('');
  const [isSandboxMode, setIsSandboxMode] = useState<boolean>(false);
  const [liveRefreshTick, setLiveRefreshTick] = useState<number>(0);

  // Subscribe to storage updates so live figures stay accurate
  useEffect(() => {
    const unsub = storageService.subscribe(() => {
      setLiveRefreshTick(t => t + 1);
    });
    return () => unsub();
  }, []);

  // Resolve live context for selected line
  const lineSnapshot = useMemo(() => {
    const monitoring: LineLiveMonitoringData | undefined = storageService.getLineMonitoring(selectedLineId);
    const configs = storageService.getLineConfigs();
    const activeConfig =
      configs.find(c => c.lineId === selectedLineId && c.isActive) ||
      configs.find(c => c.lineId === selectedLineId) ||
      monitoring?.activeConfig ||
      null;
    const standards = storageService.getLifeStandards();
    const stocks = storageService.getSpareStocks();
    const partMasters = storageService.getPartMasters();

    const rawItems = monitoring?.items || [];
    const computedItems: PartLiveTrackingItem[] = rawItems.map(item => {
      const rawCode = (item.partCode || '').trim();
      const strippedCode = rawCode.replace(/^(E\d+(?:-\d+)?-)/i, '').trim();
      const matchedPart = partMasters.find(
        p =>
          p.partCode.toLowerCase() === rawCode.toLowerCase() ||
          p.partCode.toLowerCase() === strippedCode.toLowerCase() ||
          (item.partName && p.partName.toLowerCase() === item.partName.toLowerCase())
      );
      const permanentCode = matchedPart?.partCode || strippedCode || rawCode;

      return calculatePartMetrics(
        {
          slotId: item.slotId || `SLOT-${selectedLineId}-${permanentCode}`,
          partCode: permanentCode,
          partName: item.partName || matchedPart?.partName || item.stagePunchDie,
          stagePunchDie: item.stagePunchDie || matchedPart?.stageName || 'Die Stage',
          position: item.position || item.stagePunchDie || 'ALL',
          installQty: item.installQty,
          backupQty: item.backupQty,
          usedShot: item.usedShot !== undefined ? item.usedShot : item.currentShot,
          currentShot: item.usedShot !== undefined ? item.usedShot : item.currentShot,
          shotAtLastChange: item.shotAtLastChange ?? item.lastChangeShot,
          lastChangeShot: item.shotAtLastChange ?? item.lastChangeShot,
          regrindCount: item.regrindCount,
          totalMmGround: item.totalMmGround,
          lifeLimit: item.lifeLimit
        },
        activeConfig,
        standards,
        stocks,
        monitoring?.dailyShot || 0
      );
    });

    return {
      monitoring,
      activeConfig,
      standards,
      stocks,
      items: computedItems
    };
  }, [selectedLineId, liveRefreshTick]);

  // Keep selectedPartCode valid when switching lines
  useEffect(() => {
    if (lineSnapshot.items.length === 0) {
      setSelectedPartCode('');
      return;
    }
    const stillExists = lineSnapshot.items.some(i => i.partCode === selectedPartCode);
    if (!stillExists) {
      setSelectedPartCode(lineSnapshot.items[0].partCode);
    }
  }, [lineSnapshot.items, selectedPartCode]);

  const activeLiveItem: PartLiveTrackingItem | null = useMemo(() => {
    if (lineSnapshot.items.length === 0) return null;
    return (
      lineSnapshot.items.find(i => i.partCode === selectedPartCode) ||
      lineSnapshot.items[0]
    );
  }, [lineSnapshot.items, selectedPartCode]);

  const matchedStandard = useMemo(() => {
    if (!activeLiveItem || !lineSnapshot.activeConfig) return null;
    return findMatchingLifeStandard(
      lineSnapshot.standards,
      lineSnapshot.activeConfig,
      activeLiveItem.partCode,
      activeLiveItem.position
    );
  }, [activeLiveItem, lineSnapshot.activeConfig, lineSnapshot.standards]);

  const liveInputs: SandboxValues = useMemo(() => {
    const dailyShot = lineSnapshot.monitoring?.dailyShot || 0;
    const usedShot = activeLiveItem
      ? activeLiveItem.usedShot !== undefined
        ? activeLiveItem.usedShot
        : activeLiveItem.currentShot || 0
      : 0;
    const lifeLimit = activeLiveItem?.lifeLimit || 0;
    const installQty = activeLiveItem?.installQty || 0;
    const lineStockQty =
      activeLiveItem?.lineStockQty !== undefined
        ? activeLiveItem.lineStockQty
        : activeLiveItem?.backupQty || 0;
    const totalStockQty =
      activeLiveItem?.totalStockQty !== undefined
        ? activeLiveItem.totalStockQty
        : lineStockQty;

    return {
      dailyShot,
      usedShot,
      lifeLimit,
      installQty,
      lineStockQty,
      totalStockQty
    };
  }, [lineSnapshot.monitoring?.dailyShot, activeLiveItem]);

  const [sandbox, setSandbox] = useState<SandboxValues>(liveInputs);

  // Sync sandbox inputs from live whenever not actively editing in sandbox mode
  useEffect(() => {
    if (!isSandboxMode) {
      setSandbox(liveInputs);
    }
  }, [liveInputs, isSandboxMode]);

  const eff = isSandboxMode ? sandbox : liveInputs;

  // Derived step-by-step calculations mirroring calculationService.ts + TvTableRow.tsx
  const derived = useMemo(() => {
    const warningTh = settings.warningThresholdPercent || 70;
    const prepareTh = settings.prepareThresholdPercent || 85;
    const criticalTh = settings.criticalThresholdPercent || 95;

    const isStdMissing = eff.lifeLimit <= 0;
    const rawPercent = !isStdMissing ? (eff.usedShot / eff.lifeLimit) * 100 : 0;
    const usagePercent = !isStdMissing ? Math.min(100, Math.round(rawPercent)) : 0;

    const remainingShot = !isStdMissing ? Math.max(0, eff.lifeLimit - eff.usedShot) : 0;
    const rawDays = eff.dailyShot > 0 && remainingShot > 0 ? remainingShot / eff.dailyShot : 0;
    const daysRemaining =
      eff.dailyShot > 0 && remainingShot > 0 ? Math.ceil(rawDays) : 0;

    const lifeStatus = determineLifeStatus(usagePercent, isStdMissing, false, {
      warningThresholdPercent: warningTh,
      prepareThresholdPercent: prepareTh,
      criticalThresholdPercent: criticalTh
    });

    const isZeroInstall = eff.installQty <= 0;
    const isLowStock = eff.lineStockQty <= 0;

    let signalLabel = tr('ปกติ (ไม่ขึ้นจุดเตือน)', 'Normal (No alert dot)', '정상 (경고 표시 없음)');
    let signalTone: 'none' | 'yellow' | 'amber' | 'rose' | 'orange' = 'none';

    if (lifeStatus === 'OVER_LIFE' || usagePercent >= 100) {
      signalLabel = tr('สีแดง — เกินอายุมาตรฐาน (Over Life)', 'Red — Over Life Limit', '빨강 — 수명 초과 (Over Life)');
      signalTone = 'rose';
    } else if (lifeStatus === 'CRITICAL') {
      signalLabel = tr(
        `สีแดง — วิกฤต (>= ${criticalTh}%)`,
        `Red — CRITICAL (>= ${criticalTh}%)`,
        `빨강 — 위험 CRITICAL (>= ${criticalTh}%)`
      );
      signalTone = 'rose';
    } else if (lifeStatus === 'PREPARE') {
      signalLabel = tr(
        `สีส้มอำพัน — เตรียมเปลี่ยน (>= ${prepareTh}%)`,
        `Amber — PREPARE (>= ${prepareTh}%)`,
        `주황 — 교체 준비 PREPARE (>= ${prepareTh}%)`
      );
      signalTone = 'amber';
    } else if (lifeStatus === 'WARNING') {
      signalLabel = tr(
        `สีเหลือง — เฝ้าระวัง (>= ${warningTh}%)`,
        `Yellow — WARNING (>= ${warningTh}%)`,
        `노랑 — 주의 WARNING (>= ${warningTh}%)`
      );
      signalTone = 'yellow';
    } else if (isLowStock) {
      signalLabel = tr(
        'สีส้ม — สต็อกเฉพาะไลน์หมด / ต้องสั่งซื้อ',
        'Orange — Line Stock Empty / Order Required',
        '주황 — 라인 재고 소진 / 발주 필요'
      );
      signalTone = 'orange';
    }

    const daysDisplayText = isStdMissing
      ? 'STANDARD NOT SET'
      : daysRemaining > 0
      ? tr(`${formatShots(daysRemaining)} วัน`, `${formatShots(daysRemaining)} days`, `${formatShots(daysRemaining)} 일`)
      : remainingShot === 0
      ? '0 (OVER LIFE)'
      : tr('0 (ยังไม่เดินเครื่องวันนี้ / ไม่มีพยากรณ์)', '0 (No daily output today / No forecast)', '0 (금일 가동 없음 / 예측 불가)');

    return {
      warningTh,
      prepareTh,
      criticalTh,
      isStdMissing,
      rawPercent,
      usagePercent,
      remainingShot,
      rawDays,
      daysRemaining,
      daysDisplayText,
      lifeStatus,
      isZeroInstall,
      isLowStock,
      signalLabel,
      signalTone
    };
  }, [eff, settings, isTH, isKO]);

  const handleResetToLive = () => {
    setSandbox(liveInputs);
    setIsSandboxMode(false);
  };

  const machineShotTotal = lineSnapshot.monitoring?.machineShotTotal || 0;

  return (
    <div className="space-y-6 font-sans text-slate-100">
      {/* 1. LINE & PART SELECTOR + SANDBOX CONTROLS */}
      <div className="liquid-glass-card border border-white/10 rounded-3xl p-5 space-y-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight text-balance">
              {tr(
                'หลักการคำนวณ 7 คอลัมน์หน้า Monitor (คำนวณสดและจำลองตัวเลข)',
                '7-Column Monitor Calculation Logic (Live Data & Sandbox Simulator)',
                '모니터링 7개 열 계산 로직 (실시간 값 및 시뮬레이션 테스트)'
              )}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 font-sans">
              {tr(
                'เลือกสายการผลิตและชิ้นส่วนเพื่อดูที่มาของข้อมูลจริง หรือสลับเป็นโหมดจำลองตัวเลขเพื่อทดสอบสูตรคำนวณทีละขั้น',
                'Select a production line and part to trace real-time values, or switch to Sandbox mode to test each formula step-by-step.',
                '생산 라인과 부품을 선택해 실시간 데이터 출처를 확인하거나, 시뮬레이션 모드로 전환하여 계산 공식을 단계별로 테스트하세요.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center p-1 rounded-xl bg-black/50 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setIsSandboxMode(false);
                  setSandbox(liveInputs);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  !isSandboxMode
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{tr('ค่าสดจากเครื่อง', 'Live Machine Data', '실시간 설비 데이터')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSandbox(liveInputs);
                  setIsSandboxMode(true);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isSandboxMode
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{tr('จำลองตัวเลขเอง', 'Sandbox Simulator', '수치 시뮬레이션')}</span>
              </button>
            </div>

            {isSandboxMode && (
              <button
                type="button"
                onClick={handleResetToLive}
                className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr('รีเซ็ตเป็นค่าสด', 'Reset to Live', '실시간 값으로 초기화')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Line Switcher & Part Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-7 space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              {tr('สายการผลิต (Line)', 'Production Line', '생산 라인 (Line)')}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {LINES_LIST.map(lineId => (
                <button
                  key={lineId}
                  type="button"
                  onClick={() => {
                    setSelectedLineId(lineId);
                    setIsSandboxMode(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    selectedLineId === lineId
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-black/30 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                  }`}
                >
                  {lineId}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              {tr(
                `เลือกชิ้นส่วนบนหน้า Monitor (${lineSnapshot.items.length} รายการ)`,
                `Select Monitored Part (${lineSnapshot.items.length} items)`,
                `모니터링 부품 선택 (${lineSnapshot.items.length}개)`
              )}
            </label>
            <select
              value={activeLiveItem?.partCode || ''}
              onChange={e => {
                setSelectedPartCode(e.target.value);
                setIsSandboxMode(false);
              }}
              className="w-full bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              {lineSnapshot.items.length === 0 ? (
                <option value="">{tr('ไม่พบข้อมูลชิ้นส่วนในไลน์นี้', 'No parts found on this line', '이 라인에 등록된 부품이 없습니다')}</option>
              ) : (
                lineSnapshot.items.map(it => (
                  <option key={it.slotId} value={it.partCode}>
                    {it.partName} ({it.partCode})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Interactive Parameter Inputs (Live Readout or Sandbox Editable) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-white/10 font-mono">
          <div className="bg-black/35 border border-white/10 rounded-xl p-3 space-y-1">
            <div className="text-[11px] font-sans text-slate-400">
              {tr('มาตรฐานอายุ (Shot)', 'Life Standard (Shots)', '수명 기준 (Shots)')}
            </div>
            {isSandboxMode ? (
              <input
                type="number"
                min={0}
                step={100000}
                value={sandbox.lifeLimit}
                onChange={e =>
                  setSandbox(s => ({ ...s, lifeLimit: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                }
                className="w-full bg-slate-950 border border-amber-500/60 rounded-lg px-2 py-1 text-sm font-bold text-amber-300 tabular-nums focus:outline-none focus:border-amber-400"
              />
            ) : (
              <div className="text-sm sm:text-base font-bold text-white tabular-nums">
                {eff.lifeLimit > 0 ? formatShots(eff.lifeLimit) : 'NOT SET'}
              </div>
            )}
          </div>

          <div className="bg-black/35 border border-white/10 rounded-xl p-3 space-y-1">
            <div className="text-[11px] font-sans text-slate-400">
              {tr('ยอดผลิตปัจจุบัน', 'Current Shot Count', '현재 타수')}
            </div>
            {isSandboxMode ? (
              <input
                type="number"
                min={0}
                step={1000}
                value={sandbox.usedShot}
                onChange={e =>
                  setSandbox(s => ({ ...s, usedShot: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                }
                className="w-full bg-slate-950 border border-amber-500/60 rounded-lg px-2 py-1 text-sm font-bold text-emerald-300 tabular-nums focus:outline-none focus:border-amber-400"
              />
            ) : (
              <div className="text-sm sm:text-base font-bold text-emerald-400 tabular-nums">
                {formatShots(eff.usedShot)}
              </div>
            )}
          </div>

          <div className="bg-black/35 border border-cyan-500/30 rounded-xl p-3 space-y-1">
            <div className="text-[11px] font-sans text-cyan-300">
              {tr('ยอดผลิตวันนี้ (ตัวหารวัน)', 'Today Output (Daily Rate)', '금일 생산 타수 (일평균 기준)')}
            </div>
            {isSandboxMode ? (
              <input
                type="number"
                min={0}
                step={1000}
                value={sandbox.dailyShot}
                onChange={e =>
                  setSandbox(s => ({ ...s, dailyShot: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                }
                className="w-full bg-slate-950 border border-amber-500/60 rounded-lg px-2 py-1 text-sm font-bold text-cyan-300 tabular-nums focus:outline-none focus:border-amber-400"
              />
            ) : (
              <div className="text-sm sm:text-base font-bold text-cyan-300 tabular-nums">
                {formatShots(eff.dailyShot)}
              </div>
            )}
          </div>

          <div className="bg-black/35 border border-white/10 rounded-xl p-3 space-y-1">
            <div className="text-[11px] font-sans text-slate-400">
              {tr('จำนวนติดตั้ง (EA)', 'Install Qty (EA)', '장착 수량 (EA)')}
            </div>
            {isSandboxMode ? (
              <input
                type="number"
                min={0}
                value={sandbox.installQty}
                onChange={e =>
                  setSandbox(s => ({ ...s, installQty: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                }
                className="w-full bg-slate-950 border border-amber-500/60 rounded-lg px-2 py-1 text-sm font-bold text-white tabular-nums focus:outline-none focus:border-amber-400"
              />
            ) : (
              <div className="text-sm sm:text-base font-bold text-white tabular-nums">
                {eff.installQty > 0 ? formatShots(eff.installQty) : '0 (NOT SET)'}
              </div>
            )}
          </div>

          <div className="bg-black/35 border border-white/10 rounded-xl p-3 space-y-1">
            <div className="text-[11px] font-sans text-slate-400">
              {tr(`สต็อกไลน์ ${selectedLineId}`, `Line ${selectedLineId} Stock`, `${selectedLineId} 라인 재고`)}
            </div>
            {isSandboxMode ? (
              <input
                type="number"
                min={0}
                value={sandbox.lineStockQty}
                onChange={e =>
                  setSandbox(s => ({ ...s, lineStockQty: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                }
                className="w-full bg-slate-950 border border-amber-500/60 rounded-lg px-2 py-1 text-sm font-bold text-white tabular-nums focus:outline-none focus:border-amber-400"
              />
            ) : (
              <div
                className={`text-sm sm:text-base font-bold tabular-nums ${
                  eff.lineStockQty <= 0 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {formatShots(eff.lineStockQty)}
              </div>
            )}
          </div>

          <div className="bg-black/35 border border-white/10 rounded-xl p-3 space-y-1">
            <div className="text-[11px] font-sans text-slate-400">
              {tr('สต็อกรวมทุกไลน์', 'Total Stock (All Lines)', '전체 라인 총 재고')}
            </div>
            {isSandboxMode ? (
              <input
                type="number"
                min={0}
                value={sandbox.totalStockQty}
                onChange={e =>
                  setSandbox(s => ({ ...s, totalStockQty: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                }
                className="w-full bg-slate-950 border border-amber-500/60 rounded-lg px-2 py-1 text-sm font-bold text-slate-200 tabular-nums focus:outline-none focus:border-amber-400"
              />
            ) : (
              <div className="text-sm sm:text-base font-bold text-slate-200 tabular-nums">
                {formatShots(eff.totalStockQty)}
              </div>
            )}
          </div>
        </div>

        {/* Simulated Single-Row TV Output Strip */}
        <div className="bg-slate-950/90 border border-white/10 rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              {tr(
                `ผลลัพธ์บนแถวตาราง Monitor (${isSandboxMode ? 'ค่าจำลอง' : `ข้อมูลสด Line ${selectedLineId}`} · ยอดผลิตรวมเครื่อง ${formatShots(machineShotTotal)})`,
                `Monitor Row Preview (${isSandboxMode ? 'Sandbox' : `Live Line ${selectedLineId}`} · Machine Total ${formatShots(machineShotTotal)})`,
                `모니터 테이블 행 미리보기 (${isSandboxMode ? '시뮬레이션' : `실시간 라인 ${selectedLineId}`} · 설비 누적 ${formatShots(machineShotTotal)})`
              )}
            </span>
            <span className="font-mono text-slate-300">
              {activeLiveItem?.partName || tr('เลือกชิ้นส่วน', 'Select Part', '부품 선택')} {activeLiveItem?.partCode ? `· ${activeLiveItem.partCode}` : ''}
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[760px] grid grid-cols-7 gap-2 pt-2 border-t border-white/10 font-mono tabular-nums text-xs">
              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('1. มาตรฐานอายุ', '1. Life Standard', '1. 수명 기준')}</div>
                <div className="text-sm font-bold text-slate-100 mt-0.5">
                  {derived.isStdMissing ? 'STANDARD NOT SET' : formatShots(eff.lifeLimit)}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('2. ยอดผลิตปัจจุบัน', '2. Shot Count', '2. 현재 타수')}</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  {formatShots(eff.usedShot)}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('3. ความคืบหน้า %', '3. Progress %', '3. 진행률 %')}</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {derived.isStdMissing ? '-' : `${derived.usagePercent}%`}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('4. อายุงาน (วัน)', '4. Life Time (Days)', '4. 잔여 수명 (일)')}</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    derived.daysRemaining > 0 ? 'text-cyan-300' : 'text-amber-300'
                  }`}
                >
                  {derived.isStdMissing
                    ? 'NOT SET'
                    : derived.daysRemaining > 0
                    ? formatShots(derived.daysRemaining)
                    : '0'}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('5. จำนวนติดตั้ง', '5. Install Qty.', '5. 장착 수량')}</div>
                <div className={`text-sm font-bold mt-0.5 ${derived.isZeroInstall ? 'text-amber-400' : 'text-white'}`}>
                  {derived.isZeroInstall ? '0 (NOT SET)' : formatShots(eff.installQty)}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('6. สต็อกอะไหล่', '6. Stock Qty.', '6. 재고 수량')}</div>
                <div className={`text-sm font-bold mt-0.5 ${derived.isLowStock ? 'text-rose-400' : 'text-white'}`}>
                  {formatShots(eff.lineStockQty)}
                  {eff.totalStockQty !== eff.lineStockQty && (
                    <span className="text-[11px] text-slate-400 font-sans ml-1">
                      ({tr('รวม', 'Total', '총합')}: {formatShots(eff.totalStockQty)})
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-sans text-slate-500">{tr('7. สถานะ', '7. STATUS', '7. 상태')}</div>
                <div className="text-xs font-sans font-semibold text-slate-200 mt-0.5">
                  {derived.signalLabel}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. STEP-BY-STEP BREAKDOWN FOR EACH OF THE 7 MONITOR COLUMNS */}
      <div className="space-y-4">
        {/* Column 01: Standard Life */}
        <section className="liquid-glass-card border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
            <h4 className="text-sm sm:text-base font-bold text-white">
              {tr(
                '01. มาตรฐานอายุการใช้งาน (Standard Replacement Count)',
                '01. Life Standard (Standard Replacement Count)',
                '01. 표준 수명 기준 (Standard Replacement Count)'
              )}
            </h4>
            <span className="text-xs font-mono tabular-nums text-cyan-300">
              {tr('ผลลัพธ์', 'Result', '결과')}: {derived.isStdMissing ? 'STANDARD NOT SET' : `${formatShots(eff.lifeLimit)} ${tr('ช็อต', 'Shots', '타수')}`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <div className="font-semibold text-slate-300">
                {tr('ขั้นที่ 1 · แหล่งข้อมูลที่ดึง', 'Step 1 · Data Source', '단계 1 · 데이터 출처')}
              </div>
              <p className="text-slate-400 font-sans">
                {tr(
                  `ดึงจากฐานข้อมูล Life Standards โดยจับคู่เงื่อนไขของไลน์ ${selectedLineId} (รหัสแม่พิมพ์, วัสดุ, ขนาดท่อ และรหัสพาร์ท ${activeLiveItem?.partCode || '-'})`,
                  `Fetched from Life Standards matching Line ${selectedLineId} specs (Die Code, Material, Tube Size, and Part Code ${activeLiveItem?.partCode || '-'}).`,
                  `Life Standards 데이터베이스에서 ${selectedLineId} 라인의 조건(금형 코드, 재질, 튜브 크기, 부품 코드 ${activeLiveItem?.partCode || '-'})을 매칭하여 조회합니다.`
                )}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-300">
                {tr('ขั้นที่ 2 · ลำดับการเทียบหา', 'Step 2 · Matching Priority', '단계 2 · 매칭 우선순위')}
              </div>
              <p className="text-slate-400 font-sans">
                {tr(
                  'ตรงทุกเงื่อนไขของไลน์ → ใช้ค่าทั่วไปของท่อ/วัสดุเดียวกัน → ใช้ค่าจาก Part Master/รายการตั้งต้น',
                  'Exact line spec match → Same tube/material general rule → Part Master default standard',
                  '라인 조건 정확 일치 → 동일 튜브/재질 공통 기준 → Part Master 기본 수명 기준 순으로 적용'
                )}
                {matchedStandard ? tr(` (พบมาตรฐานที่ตรงกัน: ${formatShots(matchedStandard.lifeLimitShots)})`, ` (Matched standard: ${formatShots(matchedStandard.lifeLimitShots)})`, ` (일치 기준: ${formatShots(matchedStandard.lifeLimitShots)})`) : ''}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-300">
                {tr('ขั้นที่ 3 · เงื่อนไขพิเศษ', 'Step 3 · Fallback Rule', '단계 3 · 예외 처리')}
              </div>
              <p className="text-slate-400 font-sans">
                {tr(
                  'หากไม่มีข้อมูลมาตรฐานหรือค่าเป็น 0 ระบบจะแสดง STANDARD NOT SET และงดคำนวณ % กับจำนวนวัน',
                  'If no standard exists or the value is 0, the dashboard displays STANDARD NOT SET and skips % and day calculations.',
                  '수명 기준 데이터가 없거나 0인 경우 STANDARD NOT SET으로 표시되며 사용률(%) 및 잔여 일수 계산에서 제외됩니다.'
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Column 02: Current Shot Count */}
        <section className="liquid-glass-card border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
            <h4 className="text-sm sm:text-base font-bold text-white">
              {tr(
                '02. ยอดผลิตปัจจุบัน (Current Shot Count)',
                '02. Current Shot Count',
                '02. 현재 누적 타수 (Current Shot Count)'
              )}
            </h4>
            <span className="text-xs font-mono tabular-nums text-emerald-400">
              {tr('ผลลัพธ์', 'Result', '결과')}: {formatShots(eff.usedShot)} {tr('ช็อต', 'Shots', '타수')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <div className="font-semibold text-slate-300">
                {tr('ขั้นที่ 1 · แหล่งข้อมูลที่ดึง', 'Step 1 · Data Source', '단계 1 · 데이터 출처')}
              </div>
              <p className="text-slate-400 font-sans">
                {tr(
                  `สะสมยอดช็อตเฉพาะชิ้นส่วนนั้นตั้งแต่เปลี่ยน/รีเซ็ตครั้งล่าสุด (usedShot) แยกอิสระจากยอดผลิตรวมของตัวเครื่อง (${formatShots(machineShotTotal)})`,
                  `Tracks cumulative shots per part since the last replacement/reset (usedShot), independent from total machine counter (${formatShots(machineShotTotal)}).`,
                  `마지막 교체/초기화 이후 해당 부품의 개별 누적 타수(usedShot)를 설비 전체 누적 타수(${formatShots(machineShotTotal)})와 분리하여 집계합니다.`
                )}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-300">
                {tr('ขั้นที่ 2 · การบวกช็อตอัตโนมัติ', 'Step 2 · Auto Increment', '단계 2 · 자동 타수 합산')}
              </div>
              <p className="text-slate-400 font-sans">
                {tr(
                  'ทุกจังหวะที่เครื่อง/จำลองเดิน (หรือกรอกช็อตรายกะ) ระบบจะบวกเพิ่มทีละเท่ากับช็อตที่เพิ่มขึ้นจริง และรีเซ็ตเป็น 0 เมื่อกดเปลี่ยนยก Stage',
                  'Every PLC pulse or simulation cycle adds the exact delta shots, and resets back to 0 upon part replacement or stage reset.',
                  'PLC 또는 시뮬레이션 가동 시 실제 증가분만큼 타수가 자동 합산되며, 부품 교체 또는 스테이지 리셋 시 0으로 초기화됩니다.'
                )}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-300">
                {tr('ขั้นที่ 3 · สาเหตุที่บางแถวค้างเป็น 0', 'Step 3 · Why Rows Stay at 0', '단계 3 · 0으로 유지되는 조건')}
              </div>
              <p className="text-slate-400 font-sans">
                {tr(
                  'หาก จำนวนติดตั้ง = 0 (NOT SET) หรือสถานะเป็น PAUSED / REMOVED ระบบจะข้ามการบวกช็อตให้ชิ้นส่วนนั้นทันที',
                  'If Install Qty = 0 (NOT SET) or the slot status is PAUSED / REMOVED, the system skips adding shots for that part.',
                  '장착 수량 = 0 (NOT SET)이거나 상태가 PAUSED / REMOVED인 경우 해당 부품의 타수 합산을 건너뜁니다.'
                )}
              </p>
            </div>
          </div>

          {derived.isZeroInstall && (
            <div className="flex items-start gap-2 pt-2 border-t border-white/10 text-xs text-amber-300 font-sans">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {tr(
                  'ชิ้นส่วนนี้มีจำนวนติดตั้งเป็น 0 (NOT SET) ระบบจึงหยุดการสะสมยอดผลิตปัจจุบันไว้ที่ค่าเดิม',
                  'This part has Install Qty = 0 (NOT SET), so current shot accumulation is paused.',
                  '이 부품의 장착 수량이 0 (NOT SET)이므로 현재 타수 누적이 일시 중지되었습니다.'
                )}
              </span>
            </div>
          )}
        </section>

        {/* Column 03: Progress % */}
        <section className="liquid-glass-card border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
            <h4 className="text-sm sm:text-base font-bold text-white">
              {tr(
                '03. ความคืบหน้า % (Progress Percentage)',
                '03. Progress Percentage (%)',
                '03. 진행률 % (Progress Percentage)'
              )}
            </h4>
            <span className="text-xs font-mono tabular-nums text-cyan-300">
              {tr('ผลลัพธ์', 'Result', '결과')}: {derived.isStdMissing ? '-' : `${derived.usagePercent}%`}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
            <div className="space-y-1.5 flex-1">
              <div className="font-semibold text-slate-300">
                {tr('สูตรและขั้นตอนการคิด', 'Formula', '계산 공식')}
              </div>
              <div className="font-mono text-slate-200 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 tabular-nums flex flex-wrap items-center gap-2">
                <span>min(100, round((Current Shot ÷ Life Standard) × 100))</span>
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-slate-500 hidden lg:block shrink-0" />

            <div className="space-y-1.5 flex-1">
              <div className="font-semibold text-slate-300">
                {tr('แทนค่าจากตัวเลขปัจจุบัน', 'Live Value Substitution', '현재 수치 대입')}
              </div>
              <div className="font-mono text-slate-200 bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 tabular-nums">
                {derived.isStdMissing ? (
                  <span className="text-slate-500">
                    {tr('ไม่สามารถคำนวณได้ (ยังไม่ตั้งมาตรฐานอายุ)', 'Cannot compute (Life Standard not set)', '계산 불가 (수명 기준 미설정)')}
                  </span>
                ) : (
                  <>
                    ({formatShots(eff.usedShot)} ÷ {formatShots(eff.lifeLimit)}) × 100 ={' '}
                    <span className="text-slate-300">{derived.rawPercent.toFixed(2)}%</span>{' '}
                    → {tr('ปัดเศษ', 'Rounded', '반올림')} = <span className="text-cyan-300 font-bold">{derived.usagePercent}%</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Column 04: Life Time (Days) — Highlighted Step-by-Step Formula */}
        <section className="liquid-glass-card border border-cyan-500/40 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
            <h4 className="text-sm sm:text-base font-bold text-cyan-300">
              {tr(
                '04. อายุงาน (วัน) — วันคงเหลือก่อนครบอายุมาตรฐาน (Days Remaining Forecast)',
                '04. Life Time (Days) — Days Remaining Forecast',
                '04. 잔여 수명 (일) — 교체 기준 도달 예상 잔여 일수 (Days Remaining Forecast)'
              )}
            </h4>
            <span className="text-xs font-mono tabular-nums text-cyan-300 font-bold">
              {tr('ผลลัพธ์', 'Result', '결과')}: {derived.daysDisplayText}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            <div className="bg-black/35 border border-white/10 rounded-xl p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-200">
                {tr('ขั้นที่ 1 · หาจำนวนช็อตคงเหลือ', 'Step 1 · Remaining Shots', '단계 1 · 잔여 타수 계산')}
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                remainingShot = max(0, Life Standard - Current Shot)
              </div>
              <div className="font-mono text-sm text-white font-bold tabular-nums pt-1">
                {derived.isStdMissing
                  ? '-'
                  : `${formatShots(eff.lifeLimit)} - ${formatShots(eff.usedShot)} = ${formatShots(derived.remainingShot)} ${tr('ช็อต', 'Shots', '타수')}`}
              </div>
            </div>

            <div className="bg-black/35 border border-white/10 rounded-xl p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-200">
                {tr('ขั้นที่ 2 · ดึงตัวหารรายวันของไลน์', 'Step 2 · Line Daily Output Rate', '단계 2 · 라인 일일 생산 속도 조회')}
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                dailyShotRate = Today Output (dailyShot)
              </div>
              <div className="font-mono text-sm text-cyan-300 font-bold tabular-nums pt-1">
                {formatShots(eff.dailyShot)} {tr('ช็อต / วัน', 'Shots / Day', '타수 / 일')}
              </div>
              <p className="text-[11px] text-slate-400 font-sans">
                {tr(
                  'ระบบใช้ยอดผลิตสะสมของวันนี้เป็นความเร็วการผลิตรายวันโดยตรง',
                  'Uses cumulative daily output as the daily run-rate divisor.',
                  '금일 누적 생산 타수를 일일 생산 속도 분모로 직접 사용합니다.'
                )}
              </p>
            </div>

            <div className="bg-black/35 border border-white/10 rounded-xl p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-200">
                {tr('ขั้นที่ 3 · หารแล้วปัดขึ้นเป็นวันเต็ม', 'Step 3 · Divide & Ceil to Days', '단계 3 · 나눗셈 후 일수 올림')}
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                days = ceil(remainingShot ÷ dailyShotRate)
              </div>
              <div className="font-mono text-sm text-emerald-300 font-bold tabular-nums pt-1">
                {derived.isStdMissing ? (
                  'STANDARD NOT SET'
                ) : eff.dailyShot > 0 && derived.remainingShot > 0 ? (
                  <>
                    {formatShots(derived.remainingShot)} ÷ {formatShots(eff.dailyShot)} ={' '}
                    {derived.rawDays.toFixed(2)} → <span className="text-white">{formatShots(derived.daysRemaining)} {tr('วัน', 'days', '일')}</span>
                  </>
                ) : derived.remainingShot === 0 ? (
                  '0 (OVER LIFE)'
                ) : (
                  '0 (dailyShot = 0)'
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-300 font-sans pt-1">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>{tr('ข้อควรสังเกต:', 'Note:', '참고:')}</strong>{' '}
              {tr(
                'ช่วงเริ่มต้นวันหรือเพิ่งเปิดเครื่องที่ ยอดผลิตวันนี้ (dailyShot) ยังน้อย จำนวนวันคงเหลือจะคำนวณได้สูงและค่อยๆ ลดลงสมดุลขึ้นเมื่อยอดผลิตวันนี้เพิ่มขึ้น และหาก dailyShot = 0 ค่าที่ได้จะเป็น 0 ชั่วคราวจนกว่าเครื่องจะเริ่มเดิน',
                'Early in a shift when Today Output (dailyShot) is low, forecasted days appear higher and stabilize as daily output grows. When dailyShot = 0, days remain 0 until production starts.',
                '작업 시작 직후 금일 생산 타수(dailyShot)가 적을 때는 잔여 일수가 높게 계산되며 생산량이 증가함에 따라 안정화됩니다. dailyShot = 0인 경우 가동 전까지 0으로 표시됩니다.'
              )}
            </span>
          </div>
        </section>

        {/* Column 05 & 06 Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Column 05: Install Qty */}
          <section className="liquid-glass-card border border-white/10 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
              <h4 className="text-sm sm:text-base font-bold text-white">
                {tr('05. จำนวนติดตั้ง (Install Qty)', '05. Install Qty (EA)', '05. 장착 수량 (Install Qty)')}
              </h4>
              <span className="text-xs font-mono tabular-nums text-white">
                {tr('ผลลัพธ์', 'Result', '결과')}: {derived.isZeroInstall ? '0 (NOT SET)' : `${formatShots(eff.installQty)} EA`}
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-400 font-sans leading-relaxed">
              <p>
                <strong>{tr('ขั้นที่ 1:', 'Step 1:', '단계 1:')}</strong>{' '}
                {tr(
                  `อ่านค่าจากตารางตั้งค่า จำนวนติดตั้งอะไหล่ ของไลน์ ${selectedLineId} ตามรหัสชิ้นส่วน (installedPartQuantities)`,
                  `Reads Line ${selectedLineId} quantity from the Install Quantity Matrix by part code (installedPartQuantities).`,
                  `${selectedLineId} 라인의 부품 장착 수량 테이블(installedPartQuantities)에서 부품 코드별 수량을 읽어옵니다.`
                )}
              </p>
              <p>
                <strong>{tr('ขั้นที่ 2:', 'Step 2:', '단계 2:')}</strong>{' '}
                {tr(
                  'หากไม่ได้กำหนดใน Matrix จะถอยไปใช้ค่าตั้งต้นของชิ้นส่วน หรือจำนวนเปลี่ยนยกชุดในข้อมูลสต็อก',
                  'If unset in the matrix, falls back to part master defaults or stock replacement set qty.',
                  '매트릭스에 설정되지 않은 경우 부품 마스터 기본값 또는 예비 부품 재고 교체 수량을 사용합니다.'
                )}
              </p>
              <p>
                <strong>{tr('ขั้นที่ 3:', 'Step 3:', '단계 3:')}</strong>{' '}
                {tr(
                  'หากค่าเป็น 0 จะแสดง 0 (NOT SET) และหยุดการบวกช็อตให้ชิ้นส่วนนั้น',
                  'If value is 0, displays 0 (NOT SET) and pauses shot counting for that part.',
                  '값이 0이면 0 (NOT SET)으로 표시되며 해당 부품의 타수 누적을 중지합니다.'
                )}
              </p>
            </div>
          </section>

          {/* Column 06: Stock Qty */}
          <section className="liquid-glass-card border border-white/10 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
              <h4 className="text-sm sm:text-base font-bold text-white">
                {tr('06. สต็อกอะไหล่ (Line & Total Stock Qty)', '06. Stock Qty (Line & Total)', '06. 예비 부품 재고 (Line & Total Stock Qty)')}
              </h4>
              <span className="text-xs font-mono tabular-nums text-white">
                {tr('ผลลัพธ์', 'Result', '결과')}: {formatShots(eff.lineStockQty)} ({tr('รวม', 'Total', '총합')}: {formatShots(eff.totalStockQty)})
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-400 font-sans leading-relaxed">
              <p>
                <strong>{tr(`ตัวเลขหลักด้านบน (${formatShots(eff.lineStockQty)}):`, `Primary Value (${formatShots(eff.lineStockQty)}):`, `상단 기본 수치 (${formatShots(eff.lineStockQty)}):`)}</strong>{' '}
                {tr(
                  `ดึงตรงจากตาราง 4. จำนวนสต็อกอะไหล่ (Stock Matrix) เฉพาะคอลัมน์ของไลน์ ${selectedLineId} (stockQuantities)`,
                  `Pulled directly from Stock Matrix column for Line ${selectedLineId} (stockQuantities).`,
                  `재고 수량 매트릭스(Stock Matrix)의 ${selectedLineId} 라인 전용 열(stockQuantities)에서 직접 가져옵니다.`
                )}
              </p>
              <p>
                <strong>{tr(`ตัวเลขในวงเล็บ (รวม: ${formatShots(eff.totalStockQty)}):`, `Total in Brackets (Total: ${formatShots(eff.totalStockQty)}):`, `괄호 안 수치 (총합: ${formatShots(eff.totalStockQty)}):`)}</strong>{' '}
                {tr(
                  'ดึงจากคลังกลาง (available = onHand - reserved - quarantine) เพื่อแสดงยอดรวมทุกไลน์เมื่อไม่เท่ากับยอดรายไลน์',
                  'Computed from central inventory (available = onHand - reserved - quarantine) when total differs from line stock.',
                  '전체 라인 합계 재고(available = onHand - reserved - quarantine)가 라인별 재고와 다를 때 표시됩니다.'
                )}
              </p>
              <p>
                <strong>{tr('การตัดอัตโนมัติ:', 'Auto Stock Deduction:', '자동 재고 차감:')}</strong>{' '}
                {tr(
                  'เมื่อบันทึก เปลี่ยนอะไหล่ใหม่ หรือ แจ้งชำรุด ในผัง 2D ยอดสต็อกรายไลน์และยอดรวมจะถูกหักออกให้ทันที',
                  'Recording New Part Replacement or Broken in the 2D Layout automatically deducts both line and total stock.',
                  '2D 도면에서 신규 부품 교체 또는 파손 신고를 저장하면 라인 재고와 총 재고가 즉시 차감됩니다.'
                )}
              </p>
            </div>
          </section>
        </div>

        {/* Column 07: Order Require / Status Orb */}
        <section className="liquid-glass-card border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
            <h4 className="text-sm sm:text-base font-bold text-white">
              {tr('07. สถานะแจ้งเตือน (Alert & Order Indicator)', '07. Alert & Order Status Indicator', '07. 경고 및 발주 상태 표시 (Alert & Order Indicator)')}
            </h4>
            <span className="text-xs font-sans font-semibold text-cyan-300">
              {tr('ผลลัพธ์ปัจจุบัน', 'Current Status', '현재 상태')}: {derived.signalLabel}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4 font-medium">{tr('ลำดับตรวจเช็ก', 'Priority', '확인 순서')}</th>
                  <th className="py-2 pr-4 font-medium">{tr('เงื่อนไข', 'Condition', '조건')}</th>
                  <th className="py-2 pr-4 font-medium">{tr('เกณฑ์อ้างอิงปัจจุบัน', 'Current Threshold Rule', '현재 기준 임계값')}</th>
                  <th className="py-2 font-medium">{tr('สัญญาณที่แสดง', 'Displayed Signal', '표시 신호')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono">
                <tr className={derived.lifeStatus === 'OVER_LIFE' || derived.lifeStatus === 'CRITICAL' ? 'bg-rose-950/30 text-rose-200' : 'text-slate-300'}>
                  <td className="py-2 pr-4">1</td>
                  <td className="py-2 pr-4 font-sans">{tr('วิกฤต / เกินอายุ', 'Critical / Over Life', '위험 / 수명 초과')}</td>
                  <td className="py-2 pr-4 tabular-nums">{tr(`ความคืบหน้า >= ${derived.criticalTh}% (หรือ >= 100%)`, `Progress >= ${derived.criticalTh}% (or >= 100%)`, `진행률 >= ${derived.criticalTh}% (또는 >= 100%)`)}</td>
                  <td className="py-2 font-sans font-semibold text-rose-400">{tr('วงกลมสีแดง (CRITICAL / OVER LIFE)', 'Red Orb (CRITICAL / OVER LIFE)', '빨간색 신호 (CRITICAL / OVER LIFE)')}</td>
                </tr>
                <tr className={derived.lifeStatus === 'PREPARE' ? 'bg-amber-950/30 text-amber-200' : 'text-slate-300'}>
                  <td className="py-2 pr-4">2</td>
                  <td className="py-2 pr-4 font-sans">{tr('เตรียมเปลี่ยนอะไหล่', 'Prepare Replacement', '교체 준비')}</td>
                  <td className="py-2 pr-4 tabular-nums">{tr(`ความคืบหน้า ${derived.prepareTh}% – ${derived.criticalTh - 1}%`, `Progress ${derived.prepareTh}% – ${derived.criticalTh - 1}%`, `진행률 ${derived.prepareTh}% – ${derived.criticalTh - 1}%`)}</td>
                  <td className="py-2 font-sans font-semibold text-amber-400">{tr('วงกลมสีส้มอำพัน (PREPARE)', 'Amber Orb (PREPARE)', '주황색 신호 (PREPARE)')}</td>
                </tr>
                <tr className={derived.lifeStatus === 'WARNING' ? 'bg-yellow-950/30 text-yellow-200' : 'text-slate-300'}>
                  <td className="py-2 pr-4">3</td>
                  <td className="py-2 pr-4 font-sans">{tr('เฝ้าระวัง', 'Warning Watch', '주의 경고')}</td>
                  <td className="py-2 pr-4 tabular-nums">{tr(`ความคืบหน้า ${derived.warningTh}% – ${derived.prepareTh - 1}%`, `Progress ${derived.warningTh}% – ${derived.prepareTh - 1}%`, `진행률 ${derived.warningTh}% – ${derived.prepareTh - 1}%`)}</td>
                  <td className="py-2 font-sans font-semibold text-yellow-300">{tr('วงกลมสีเหลือง (WARNING)', 'Yellow Orb (WARNING)', '노란색 신호 (WARNING)')}</td>
                </tr>
                <tr className={derived.signalTone === 'orange' ? 'bg-orange-950/30 text-orange-200' : 'text-slate-300'}>
                  <td className="py-2 pr-4">4</td>
                  <td className="py-2 pr-4 font-sans">{tr('สต็อกหมด / รอสั่งซื้อ', 'Out of Stock / Order Required', '재고 소진 / 발주 대기')}</td>
                  <td className="py-2 pr-4 font-sans">{tr('สต็อกเฉพาะไลน์ = 0 หรือ LOW / OUT OF STOCK', 'Line stock = 0 or LOW / OUT OF STOCK', '라인 재고 = 0 또는 LOW / OUT OF STOCK')}</td>
                  <td className="py-2 font-sans font-semibold text-orange-400">{tr('วงกลมสีส้ม (ORDER REQUIRED)', 'Orange Orb (ORDER REQUIRED)', '주황색 신호 (ORDER REQUIRED)')}</td>
                </tr>
                <tr className={derived.signalTone === 'none' ? 'bg-emerald-950/20 text-emerald-200' : 'text-slate-300'}>
                  <td className="py-2 pr-4">5</td>
                  <td className="py-2 pr-4 font-sans">{tr('ปกติและมีสต็อก', 'Normal & In Stock', '정상 및 재고 충분')}</td>
                  <td className="py-2 pr-4 tabular-nums">{tr(`< ${derived.warningTh}% และ สต็อกเฉพาะไลน์ > 0`, `< ${derived.warningTh}% and Line Stock > 0`, `< ${derived.warningTh}% 및 라인 재고 > 0`)}</td>
                  <td className="py-2 font-sans font-semibold text-emerald-400">{tr('ปกติ (ไม่แสดงจุดเตือน)', 'Normal (No alert dot)', '정상 (경고 표시 없음)')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
