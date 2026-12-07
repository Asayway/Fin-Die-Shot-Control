import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  X,
  Printer,
  QrCode,
  Search,
  CheckSquare,
  Square,
  Grid3X3,
  FileText,
  Hash,
  Loader2,
} from 'lucide-react';
import { UnifiedPartMasterRow } from '../../views/PartMasterView';
import {
  CANONICAL_LINE_ORDER,
  formatPartQrPayload,
  getPartApplicableLines,
} from '../../utils/partQrUtils';
import { IndustrialPartLabelCard } from './PartQrLabelModal';
import { useLanguage } from '../../i18n';

interface BatchPartQrPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  allParts: UnifiedPartMasterRow[];
  filteredParts: UnifiedPartMasterRow[];
}

type ScopeMode = 'ALL' | 'FILTERED';
type PrintLayoutMode = 'A4_GRID' | 'THERMAL_SINGLE';

export const BatchPartQrPrintModal: React.FC<BatchPartQrPrintModalProps> = ({
  isOpen,
  onClose,
  allParts,
  filteredParts,
}) => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const tr = (th: string, en: string, ko: string) => (isTH ? th : isKO ? ko : en);

  const hasActiveExternalFilter = filteredParts.length < allParts.length;
  const [scopeMode, setScopeMode] = useState<ScopeMode>('ALL');
  const [lineFilter, setLineFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>('A4_GRID');
  const [selectedSerialNo, setSelectedSerialNo] = useState<string>('SN-01');
  const [deselectedCodes, setDeselectedCodes] = useState<Set<string>>(new Set());
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [generatedCount, setGeneratedCount] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setScopeMode(hasActiveExternalFilter ? 'FILTERED' : 'ALL');
      setDeselectedCodes(new Set());
      setSearchQuery('');
      setLineFilter('ALL');
    }
  }, [isOpen, hasActiveExternalFilter]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('qr-printing');
    return () => {
      document.body.classList.remove('qr-printing');
    };
  }, [isOpen]);

  const baseParts = useMemo(() => {
    return scopeMode === 'FILTERED' ? filteredParts : allParts;
  }, [scopeMode, filteredParts, allParts]);

  const visibleParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseParts.filter((part) => {
      const lines = getPartApplicableLines(part);
      if (lineFilter !== 'ALL' && !lines.includes(lineFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        part.partName.toLowerCase().includes(q) ||
        part.partCode.toLowerCase().includes(q) ||
        part.drawingNo.toLowerCase().includes(q) ||
        part.stage.toLowerCase().includes(q) ||
        lines.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [baseParts, lineFilter, searchQuery]);

  const selectedParts = useMemo(() => {
    return visibleParts.filter((p) => !deselectedCodes.has(p.partCode));
  }, [visibleParts, deselectedCodes]);

  // Batch-generate QR DataURLs whenever modal opens or visibleParts change
  useEffect(() => {
    if (!isOpen || visibleParts.length === 0) {
      setGeneratedCount(0);
      setIsGenerating(false);
      return;
    }

    let cancelled = false;
    setIsGenerating(true);

    const generateAll = async () => {
      const nextMap: Record<string, string> = {};
      const chunkSize = 12;

      for (let i = 0; i < visibleParts.length; i += chunkSize) {
        if (cancelled) return;
        const chunk = visibleParts.slice(i, i + chunkSize);
        const results = await Promise.all(
          chunk.map(async (part) => {
            const payload = formatPartQrPayload(part);
            try {
              const url = await QRCode.toDataURL(payload, {
                margin: 1,
                width: 220,
                errorCorrectionLevel: 'M',
                color: {
                  dark: '#000000',
                  light: '#ffffff',
                },
              });
              return { key: part.partCode, url };
            } catch (err) {
              console.error('QR generation failed for', part.partCode, err);
              return { key: part.partCode, url: '' };
            }
          })
        );

        if (cancelled) return;
        results.forEach(({ key, url }) => {
          if (url) nextMap[key] = url;
        });
        setGeneratedCount(Math.min(visibleParts.length, i + chunk.length));
        setQrMap((prev) => ({ ...prev, ...nextMap }));
      }

      if (!cancelled) {
        setIsGenerating(false);
      }
    };

    generateAll();

    return () => {
      cancelled = true;
    };
  }, [isOpen, visibleParts]);

  if (!isOpen) return null;

  const toggleSelectPart = (partCode: string) => {
    setDeselectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(partCode)) {
        next.delete(partCode);
      } else {
        next.add(partCode);
      }
      return next;
    });
  };

  const handleSelectAllVisible = () => {
    setDeselectedCodes((prev) => {
      const next = new Set(prev);
      visibleParts.forEach((p) => next.delete(p.partCode));
      return next;
    });
  };

  const handleDeselectAllVisible = () => {
    setDeselectedCodes((prev) => {
      const next = new Set(prev);
      visibleParts.forEach((p) => next.add(p.partCode));
      return next;
    });
  };

  const handlePrintAll = () => {
    if (selectedParts.length === 0) return;
    window.print();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-xs font-mono animate-fadeIn select-none">
        <div className="bg-[#181818] border border-[#555555] shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[94vh]">
          {/* Header Bar */}
          <div className="bg-[#242424] border-b border-[#444444] px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <QrCode className="w-5 h-5 text-[#00FF00] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider truncate">
                  BATCH PRINT ALL PART QR CODES
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {tr(
                    'พิมพ์ฉลาก QR Code ทุกรายการพร้อมกัน (ข้อมูลใน QR: ชื่อชิ้นงาน + ไลน์ที่ใช้งาน)',
                    'Batch print QR code labels for all parts (QR Payload: Part Name + Applicable Lines)',
                    '모든 부품 QR 코드 라벨 일괄 인쇄 (QR 데이터: 부품명 + 적용 라인)'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-[#333333] text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label={tr('ปิดหน้าต่าง', 'Close window', '창 닫기')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Control Toolbar */}
          <div className="bg-[#1e1e1e] border-b border-[#333333] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Left Filters */}
              <div className="flex flex-wrap items-center gap-2">
                {hasActiveExternalFilter && (
                  <div className="flex items-center bg-[#111111] border border-[#444444] p-0.5">
                    <button
                      type="button"
                      onClick={() => setScopeMode('FILTERED')}
                      className={`px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        scopeMode === 'FILTERED'
                          ? 'bg-[#00FF00] text-black'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tr(`ตามตัวกรองตาราง (${filteredParts.length})`, `Filtered (${filteredParts.length})`, `필터 적용 (${filteredParts.length})`)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScopeMode('ALL')}
                      className={`px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        scopeMode === 'ALL'
                          ? 'bg-[#00FF00] text-black'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tr(`ทั้งหมด (${allParts.length})`, `All (${allParts.length})`, `전체 (${allParts.length})`)}
                    </button>
                  </div>
                )}

                <select
                  value={lineFilter}
                  onChange={(e) => setLineFilter(e.target.value)}
                  className="bg-[#111111] text-white border border-[#555555] px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:border-[#00FF00]"
                >
                  <option value="ALL">{tr('ทุกไลน์ผลิต (All Lines)', 'All Production Lines', '전체 생산 라인 (All Lines)')}</option>
                  {CANONICAL_LINE_ORDER.map((line) => (
                    <option key={line} value={line}>
                      {tr(`เฉพาะไลน์ ${line}`, `Line ${line} Only`, `${line} 라인만`)}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={tr('ค้นหาชื่อชิ้นงาน / รหัส...', 'Search part name / code...', '부품명 / 코드 검색...')}
                    className="bg-[#111111] text-white border border-[#555555] pl-8 pr-3 py-1.5 text-xs w-52 focus:outline-none focus:border-[#00FF00]"
                  />
                </div>
              </div>

              {/* Right Layout & Print Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-[#111111] border border-[#444444] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLayoutMode('A4_GRID')}
                    className={`px-2.5 py-1 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      layoutMode === 'A4_GRID'
                        ? 'bg-sky-500 text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    <span>{tr('ตารางสติ๊กเกอร์ A4', 'A4 Sticker Grid', 'A4 스티커 그리드')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('THERMAL_SINGLE')}
                    className={`px-2.5 py-1 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      layoutMode === 'THERMAL_SINGLE'
                        ? 'bg-sky-500 text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{tr('สติ๊กเกอร์เต็มใบ 100×60mm', 'Full Thermal 100×60mm', '100×60mm 감열 라벨')}</span>
                  </button>
                </div>

                {layoutMode === 'THERMAL_SINGLE' && (
                  <div className="flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-[#FFCC00]" />
                    <select
                      value={selectedSerialNo}
                      onChange={(e) => setSelectedSerialNo(e.target.value)}
                      className="bg-[#111111] text-[#00FF00] border border-[#555555] px-2 py-1.5 text-xs font-bold focus:outline-none"
                    >
                      <option value="SN-01">SN-01</option>
                      <option value="SN-02">SN-02</option>
                      <option value="SN-03">SN-03</option>
                      <option value="SN-04">SN-04</option>
                      <option value="LOT-202501">LOT-202501</option>
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePrintAll}
                  disabled={selectedParts.length === 0 || isGenerating}
                  className="px-4 py-1.5 bg-[#00FF00] hover:bg-[#00dd00] disabled:bg-slate-700 disabled:text-slate-400 text-black text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  {isGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isGenerating
                      ? tr(`กำลังสร้าง QR (${generatedCount}/${visibleParts.length})`, `Generating QR (${generatedCount}/${visibleParts.length})`, `QR 생성 중 (${generatedCount}/${visibleParts.length})`)
                      : tr(`สั่งพิมพ์ทั้งหมด (${selectedParts.length} รายการ)`, `Print Selected (${selectedParts.length})`, `선택 인쇄 (${selectedParts.length}건)`)}
                  </span>
                </button>
              </div>
            </div>

            {/* Selection Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2c2c2c] text-xs">
              <div className="flex items-center gap-3 text-slate-300 tabular-nums">
                <span>
                  {tr('แสดงทั้งหมด', 'Showing', '표시:')} <strong className="text-white">{visibleParts.length}</strong> {tr('รายการ', 'items', '건')}
                </span>
                <span className="text-slate-600">|</span>
                <span>
                  {tr('เลือกพิมพ์', 'Selected for Print', '인쇄 선택:')} <strong className="text-[#00FF00]">{selectedParts.length}</strong> {tr('รายการ', 'items', '건')}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-[11px] text-slate-400">
                  {tr('คลิกที่การ์ดเพื่อเลือก/ยกเลิกการพิมพ์เฉพาะรายการ', 'Click any card to toggle print selection', '카드를 클릭하여 인쇄 여부를 선택/해제하세요')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllVisible}
                  className="px-2.5 py-1 bg-[#282828] hover:bg-[#333333] text-slate-200 border border-[#555555] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#00FF00]" />
                  <span>{tr('เลือกทั้งหมด', 'Select All', '전체 선택')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAllVisible}
                  className="px-2.5 py-1 bg-[#282828] hover:bg-[#333333] text-slate-300 border border-[#555555] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                  <span>{tr('ล้างการเลือก', 'Clear Selection', '선택 해제')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Preview Sheet Area */}
          <div className="p-4 overflow-y-auto flex-1 bg-[#0a0a0a]">
            {visibleParts.length === 0 ? (
              <div className="h-60 flex flex-col items-center justify-center text-slate-400 text-xs gap-2 border border-dashed border-[#333333]">
                <QrCode className="w-8 h-8 text-slate-600" />
                <span>{tr('ไม่พบรายการชิ้นส่วนที่ตรงกับเงื่อนไขการค้นหา', 'No parts matched your search criteria.', '검색 조건과 일치하는 부품이 없습니다.')}</span>
              </div>
            ) : layoutMode === 'A4_GRID' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleParts.map((part) => {
                  const isSelected = !deselectedCodes.has(part.partCode);
                  const payload = formatPartQrPayload(part);
                  const lines = getPartApplicableLines(part);
                  const qrUrl = qrMap[part.partCode] || '';

                  return (
                    <div
                      key={part.partCode}
                      onClick={() => toggleSelectPart(part.partCode)}
                      className={`p-3 bg-white text-black border-2 transition-all cursor-pointer relative ${
                        isSelected
                          ? 'border-[#00FF00] ring-2 ring-[#00FF00]/40'
                          : 'border-slate-400 opacity-45 grayscale'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 border-b border-slate-300 pb-1.5 mb-2">
                        <div className="min-w-0">
                          <div className="text-xs font-black leading-tight text-black truncate" title={part.partName}>
                            {part.partName}
                          </div>
                          <div className="text-[10px] font-bold text-slate-600 truncate">
                            {part.drawingNo} · {part.stage}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 shrink-0 ${
                            isSelected ? 'bg-black text-[#00FF00]' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isSelected ? tr('เลือก', 'PICK', '선택') : tr('ข้าม', 'SKIP', '제외')}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-24 h-24 shrink-0 border border-slate-300 bg-white flex items-center justify-center p-1">
                          {qrUrl ? (
                            <img
                              src={qrUrl}
                              alt={payload}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-200 animate-pulse" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div>
                            <div className="text-[9px] font-bold text-slate-500 uppercase">
                              LINES
                            </div>
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {lines.length > 0 ? (
                                lines.map((l) => (
                                  <span
                                    key={l}
                                    className="px-1 py-0.2 bg-black text-white text-[9px] font-black"
                                  >
                                    {l}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-slate-500">-</span>
                              )}
                            </div>
                          </div>
                          <div className="pt-1 border-t border-slate-200">
                            <div className="text-[9px] font-bold text-slate-500 uppercase">
                              QR PAYLOAD
                            </div>
                            <div className="text-[10px] font-bold text-slate-900 break-words leading-snug">
                              {payload}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                {visibleParts.map((part) => {
                  const isSelected = !deselectedCodes.has(part.partCode);
                  const qrUrl = qrMap[part.partCode] || '';
                  return (
                    <div
                      key={part.partCode}
                      onClick={() => toggleSelectPart(part.partCode)}
                      className={`cursor-pointer transition-all relative ${
                        isSelected
                          ? 'ring-2 ring-[#00FF00]'
                          : 'opacity-40 grayscale'
                      }`}
                    >
                      <IndustrialPartLabelCard
                        partRow={part}
                        serialNo={selectedSerialNo}
                        qrDataUrl={qrUrl}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-[#242424] border-t border-[#444444] px-4 py-2.5 flex items-center justify-between text-xs text-slate-400">
            <span>
              {tr(
                'ข้อมูลใน QR Code ทุกรายการ: รูปแบบ <ชื่อชิ้นงาน> <ไลน์ที่ใช้งาน> (เช่น PIERCE PUNCH (Ø5) E2 E4 E5)',
                'QR Payload Format: <Part Name> <Applicable Lines> (e.g. PIERCE PUNCH (Ø5) E2 E4 E5)',
                '모든 QR 코드 형식: <부품명> <적용 라인> (예: PIERCE PUNCH (Ø5) E2 E4 E5)'
              )}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-[#333333] hover:bg-[#444444] text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {tr('ปิดหน้าต่าง', 'Close', '닫기')}
            </button>
          </div>
        </div>
      </div>

      {/* Isolated Print Portal for Batch Printing */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="qr-print-portal p-3 bg-white text-black font-mono">
            {layoutMode === 'A4_GRID' ? (
              <div className="grid grid-cols-3 gap-2.5">
                {selectedParts.map((part) => {
                  const payload = formatPartQrPayload(part);
                  const lines = getPartApplicableLines(part);
                  const qrUrl = qrMap[part.partCode] || '';

                  return (
                    <div
                      key={part.partCode}
                      className="qr-print-card border border-black p-2 bg-white text-black flex flex-col justify-between"
                    >
                      <div className="border-b border-black pb-1 mb-1.5">
                        <div className="text-[11px] font-black leading-tight text-black">
                          {part.partName}
                        </div>
                        <div className="text-[8px] font-bold text-slate-700">
                          {part.drawingNo} · {part.stage}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-20 h-20 shrink-0 border border-slate-300 flex items-center justify-center p-0.5">
                          {qrUrl && (
                            <img
                              src={qrUrl}
                              alt={payload}
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap gap-0.5">
                            {lines.map((l) => (
                              <span
                                key={l}
                                className="px-1 py-0 bg-black text-white text-[8px] font-black"
                              >
                                {l}
                              </span>
                            ))}
                          </div>
                          <div className="text-[8px] font-bold text-slate-800 break-words leading-tight">
                            {payload}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div>
                {selectedParts.map((part, idx) => (
                  <div
                    key={part.partCode}
                    className={`py-2 flex justify-center ${
                      idx < selectedParts.length - 1 ? 'qr-print-page-break' : ''
                    }`}
                  >
                    <IndustrialPartLabelCard
                      partRow={part}
                      serialNo={selectedSerialNo}
                      qrDataUrl={qrMap[part.partCode] || ''}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
