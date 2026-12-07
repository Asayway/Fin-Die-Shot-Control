import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Search,
  Grid as GridIcon,
  Wrench,
  RefreshCw,
  RotateCcw,
  AlertOctagon,
  Sliders,
  History,
  Layers,
  ArrowRight,
  CheckCircle2,
  Camera,
  UploadCloud,
  Gauge,
  Save,
  ShieldAlert,
  Check,
  X,
  ChevronDown,
  Clock,
  User,
  MousePointerClick
} from 'lucide-react';
import { useLanguage } from '../i18n';

interface OperatorGuideViewProps {
  onNavigate?: (route: string) => void;
}

type GuideCategory = 'POPUP' | 'LAYOUT';
type CalloutAccent = 'emerald' | 'teal' | 'amber' | 'rose' | 'sky' | 'indigo' | 'blue';

interface GuideCallout {
  num: number;
  accent: CalloutAccent;
  label: string;
  description: string;
}

interface LeaderGeometry {
  num: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX: number;
  accent: CalloutAccent;
}

const ACCENT_STYLES: Record<
  CalloutAccent,
  {
    hex: string;
    pinBg: string;
    cardIdle: string;
    cardActive: string;
    boxActive: string;
    numBadge: string;
    btn: string;
  }
> = {
  emerald: {
    hex: '#34d399',
    pinBg: 'bg-emerald-400 text-slate-950 border-emerald-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-emerald-400/60',
    cardActive: 'bg-emerald-950/75 border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.28)]',
    boxActive: 'ring-2 ring-emerald-400 border-emerald-400 bg-emerald-950/30',
    numBadge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    btn: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border border-emerald-200'
  },
  teal: {
    hex: '#2dd4bf',
    pinBg: 'bg-teal-400 text-slate-950 border-teal-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-teal-400/60',
    cardActive: 'bg-teal-950/75 border-teal-400 shadow-[0_0_16px_rgba(45,212,191,0.28)]',
    boxActive: 'ring-2 ring-teal-400 border-teal-400 bg-teal-950/30',
    numBadge: 'bg-teal-500/20 text-teal-300 border-teal-400/50',
    btn: 'bg-teal-400 hover:bg-teal-300 text-slate-950 border border-teal-200'
  },
  amber: {
    hex: '#fbbf24',
    pinBg: 'bg-amber-400 text-slate-950 border-amber-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-amber-400/60',
    cardActive: 'bg-amber-950/75 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.28)]',
    boxActive: 'ring-2 ring-amber-400 border-amber-400 bg-amber-950/30',
    numBadge: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
    btn: 'bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-200'
  },
  rose: {
    hex: '#fb7185',
    pinBg: 'bg-rose-400 text-slate-950 border-rose-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-rose-400/60',
    cardActive: 'bg-rose-950/75 border-rose-400 shadow-[0_0_16px_rgba(251,113,133,0.28)]',
    boxActive: 'ring-2 ring-rose-400 border-rose-400 bg-rose-950/30',
    numBadge: 'bg-rose-500/20 text-rose-300 border-rose-400/50',
    btn: 'bg-rose-400 hover:bg-rose-300 text-slate-950 border border-rose-200'
  },
  sky: {
    hex: '#38bdf8',
    pinBg: 'bg-sky-400 text-slate-950 border-sky-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-sky-400/60',
    cardActive: 'bg-sky-950/75 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.28)]',
    boxActive: 'ring-2 ring-sky-400 border-sky-400 bg-sky-950/30',
    numBadge: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
    btn: 'bg-sky-400 hover:bg-sky-300 text-slate-950 border border-sky-200'
  },
  indigo: {
    hex: '#818cf8',
    pinBg: 'bg-indigo-400 text-slate-950 border-indigo-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-indigo-400/60',
    cardActive: 'bg-indigo-950/75 border-indigo-400 shadow-[0_0_16px_rgba(129,140,248,0.28)]',
    boxActive: 'ring-2 ring-indigo-400 border-indigo-400 bg-indigo-950/30',
    numBadge: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/50',
    btn: 'bg-indigo-400 hover:bg-indigo-300 text-slate-950 border border-indigo-200'
  },
  blue: {
    hex: '#60a5fa',
    pinBg: 'bg-blue-400 text-slate-950 border-blue-200',
    cardIdle: 'bg-black/45 border-white/10 hover:border-blue-400/60',
    cardActive: 'bg-blue-950/75 border-blue-400 shadow-[0_0_16px_rgba(96,165,250,0.28)]',
    boxActive: 'ring-2 ring-blue-400 border-blue-400 bg-blue-950/30',
    numBadge: 'bg-blue-500/20 text-blue-300 border-blue-400/50',
    btn: 'bg-blue-400 hover:bg-blue-300 text-slate-950 border border-blue-200'
  }
};

interface AnnotatedModuleCardProps {
  moduleId: string;
  badge: string;
  title: string;
  summary: string;
  icon: React.ElementType;
  accent: CalloutAccent;
  callouts: GuideCallout[];
  proTip: string;
  targetRoute: string;
  targetButtonLabel: string;
  onNavigate?: (route: string) => void;
  languageKey: string;
  interactiveHint?: string;
  renderMockup: (helpers: {
    activeNum: number | null;
    setActiveNum: (num: number | null) => void;
    wrapProps: (num: number, extraClass?: string) => {
      'data-callout-target': string;
      onMouseEnter: () => void;
      onMouseLeave: () => void;
      onClick: () => void;
      className: string;
    };
    Pin: React.FC<{ n: number }>;
  }) => React.ReactNode;
}

const AnnotatedModuleCard: React.FC<AnnotatedModuleCardProps> = ({
  moduleId,
  badge,
  title,
  summary,
  icon: Icon,
  accent,
  callouts,
  proTip,
  targetRoute,
  targetButtonLabel,
  onNavigate,
  languageKey,
  interactiveHint,
  renderMockup
}) => {
  const [activeNum, setActiveNum] = useState<number | null>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<LeaderGeometry[]>([]);
  const [svgSize, setSvgSize] = useState<{ w: number; h: number }>({ w: 1000, h: 600 });

  const measureLeaders = useCallback(() => {
    const root = splitRef.current;
    if (!root) return;
    const rootRect = root.getBoundingClientRect();
    if (rootRect.width === 0 || rootRect.height === 0) return;

    const nextLines: LeaderGeometry[] = [];
    const total = callouts.length;

    callouts.forEach((c, idx) => {
      const targetEl = root.querySelector<HTMLElement>(`[data-callout-target="${c.num}"]`);
      const cardEl = root.querySelector<HTMLElement>(`[data-callout-card="${c.num}"]`);
      if (!targetEl || !cardEl) return;

      const tRect = targetEl.getBoundingClientRect();
      const cRect = cardEl.getBoundingClientRect();

      const x1 = tRect.right - rootRect.left - 2;
      const y1 = tRect.top - rootRect.top + tRect.height / 2;
      const x2 = cRect.left - rootRect.left + 2;
      const y2 = cRect.top - rootRect.top + cRect.height / 2;

      const gutterSpan = Math.max(24, x2 - x1);
      const laneRatio = total > 1 ? (idx + 1) / (total + 1) : 0.5;
      const midX = x1 + Math.min(gutterSpan - 8, Math.max(8, gutterSpan * (0.18 + laneRatio * 0.64)));

      nextLines.push({
        num: c.num,
        x1,
        y1,
        x2,
        y2,
        midX,
        accent: c.accent
      });
    });

    setSvgSize({ w: rootRect.width, h: rootRect.height });
    setLines(nextLines);
  }, [callouts]);

  useLayoutEffect(() => {
    measureLeaders();
    const raf = requestAnimationFrame(measureLeaders);
    const t = window.setTimeout(measureLeaders, 120);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [measureLeaders, languageKey, activeNum]);

  useEffect(() => {
    const root = splitRef.current;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => measureLeaders());
    obs.observe(root);
    return () => obs.disconnect();
  }, [measureLeaders]);

  const theme = ACCENT_STYLES[accent];

  const calloutAccentByNum = useMemo(() => {
    const map = new Map<number, CalloutAccent>();
    callouts.forEach(c => map.set(c.num, c.accent));
    return map;
  }, [callouts]);

  const Pin: React.FC<{ n: number }> = ({ n }) => {
    const cAccent = calloutAccentByNum.get(n) || accent;
    const isSel = activeNum === n;
    return (
      <span
        className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-mono font-black border shadow-md transition-transform ${
          ACCENT_STYLES[cAccent].pinBg
        } ${isSel ? 'scale-115 ring-2 ring-white' : ''}`}
      >
        {n}
      </span>
    );
  };

  const wrapProps = (num: number, extraClass = '') => {
    const cAccent = calloutAccentByNum.get(num) || accent;
    const isSel = activeNum === num;
    return {
      'data-callout-target': String(num),
      onMouseEnter: () => setActiveNum(num),
      onMouseLeave: () => setActiveNum(null),
      onClick: () => setActiveNum(prev => (prev === num ? null : num)),
      className: `relative transition-all duration-150 cursor-pointer ${
        isSel ? ACCENT_STYLES[cAccent].boxActive : ''
      } ${extraClass}`
    };
  };

  return (
    <section
      id={moduleId}
      className="liquid-glass-card rounded-2xl lg:rounded-3xl p-4 sm:p-5 border border-white/10 shadow-2xl space-y-4"
    >
      {/* Clean Single-Row Module Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${theme.numBadge}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
              <span className="font-bold text-slate-200">{badge}</span>
              <span aria-hidden="true">·</span>
              <span>{summary}</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">{title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {interactiveHint && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
              <MousePointerClick className="w-3.5 h-3.5 text-slate-300" />
              {interactiveHint}
            </span>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(targetRoute)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap ${theme.btn}`}
            >
              <span>{targetButtonLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Annotated Split Anatomy: Left Realistic UI Mockup + Center SVG Leader Lines + Right Numbered Field Legend */}
      <div ref={splitRef} className="relative flex flex-col lg:flex-row lg:items-stretch gap-4 lg:gap-0">
        {/* SVG Overlay Layer spanning Mockup -> Gutter -> Callout Cards on Desktop */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full hidden lg:block z-20"
          viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {lines.map(l => {
            const cHex = ACCENT_STYLES[l.accent].hex;
            const isSel = activeNum === l.num;
            const isDimmed = activeNum !== null && !isSel;
            const pathD = `M ${l.x1} ${l.y1} L ${l.midX} ${l.y1} L ${l.midX} ${l.y2} L ${l.x2} ${l.y2}`;
            return (
              <g key={l.num} opacity={isDimmed ? 0.16 : isSel ? 1 : 0.72}>
                {/* Subtle Dark Halo for clean readability */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#090d14"
                  strokeWidth={isSel ? 5 : 4}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Colored Leader Line */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={cHex}
                  strokeWidth={isSel ? 2.6 : 1.75}
                  strokeDasharray={isSel ? undefined : '4 2.5'}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Target Anchor Dot inside Mockup Frame Edge */}
                <circle
                  cx={l.x1}
                  cy={l.y1}
                  r={isSel ? 5.5 : 4}
                  fill="#090d14"
                  stroke={cHex}
                  strokeWidth={2}
                />
                <circle cx={l.x1} cy={l.y1} r={isSel ? 2.5 : 1.8} fill={cHex} />
                {/* Destination Dot at Callout Card Left Edge */}
                <circle cx={l.x2} cy={l.y2} r={isSel ? 4.2 : 3} fill={cHex} />
              </g>
            );
          })}
        </svg>

        {/* Left Column: Miniature Authentic UI Screen Replica */}
        <div className="lg:w-[56%] flex flex-col justify-center">
          <div className="rounded-2xl bg-[#0b1019] border border-white/15 p-3 sm:p-4 shadow-inner">
            {renderMockup({ activeNum, setActiveNum, wrapProps, Pin })}
          </div>
        </div>

        {/* Middle Gutter for Crisp Orthogonal Leader Lines */}
        <div className="hidden lg:block lg:w-14 xl:w-16 shrink-0" aria-hidden="true" />

        {/* Right Column: Concise Numbered Field Definitions */}
        <div className="lg:flex-1 flex flex-col justify-between gap-2">
          {callouts.map(c => {
            const cStyle = ACCENT_STYLES[c.accent];
            const isSel = activeNum === c.num;
            return (
              <div
                key={c.num}
                data-callout-card={String(c.num)}
                onMouseEnter={() => setActiveNum(c.num)}
                onMouseLeave={() => setActiveNum(null)}
                onClick={() => setActiveNum(prev => (prev === c.num ? null : c.num))}
                className={`rounded-xl border px-3 py-2 flex items-start gap-2.5 transition-all duration-150 cursor-pointer ${
                  isSel ? cStyle.cardActive : cStyle.cardIdle
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-mono text-[11px] font-black border tabular-nums shrink-0 mt-0.5 ${
                    isSel ? cStyle.pinBg : cStyle.numBadge
                  }`}
                >
                  {String(c.num).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-white leading-snug">{c.label}</div>
                  <div className="text-[11px] text-slate-300 leading-snug mt-0.5">{c.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Pro-Tip Strip */}
      <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-[11px] text-amber-200/95">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
        <span>{proTip}</span>
      </div>
    </section>
  );
};

export const OperatorGuideView: React.FC<OperatorGuideViewProps> = ({ onNavigate }) => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';

  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>('POPUP');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewPopupAction, setPreviewPopupAction] = useState<
    'REPLACE_NEW' | 'INSTALL_REGROUND' | 'REGRIND' | 'BROKEN' | 'INSPECT_ADJUST' | 'RETROACTIVE_LOG'
  >('REPLACE_NEW');

  const categories: { id: GuideCategory; label: string; icon: React.ElementType }[] = [
    {
      id: 'POPUP',
      label: isTH ? '1. Popup บันทึกข้อมูล' : isKO ? '1. 교체 팝업' : '1. Recording Popup',
      icon: Wrench
    },
    {
      id: 'LAYOUT',
      label: isTH ? '2. ผัง 2D & เลือกหลายจุด' : isKO ? '2. 2D 도면 & 다중 선택' : '2. 2D Die Layout',
      icon: GridIcon
    }
  ];

  // =========================================================================
  // CALLOUT SPECIFICATIONS FOR ALL 6 MODULES (TH / EN / KO)
  // =========================================================================
  const popupCallouts: GuideCallout[] = useMemo(
    () => [
      {
        num: 1,
        accent: 'blue',
        label: isTH ? 'ป้ายตำแหน่งที่เลือก (Selected Pins)' : isKO ? '선택된 위치 칩 (Selected Pins)' : 'Selected Position Chips',
        description: isTH
          ? 'แสดงทุกตำแหน่งที่จิ้มมาจากผัง 2D (1 จุด หรือหลายจุด) กด × เพื่อลบจุดที่กดผิดออกได้ทันที'
          : isKO
          ? '2D 도면에서 선택한 1개 이상의 위치가 표시되며 × 버튼으로 즉시 제거할 수 있습니다.'
          : 'Lists every 2D socket picked (1 or multiple). Click × to remove a mistaken pin.'
      },
      {
        num: 2,
        accent: 'emerald',
        label: isTH ? 'แถบอายุงาน & สต็อกคงเหลือ' : isKO ? '수명 현황 및 재고 바' : 'Life Telemetry & Stock Bar',
        description: isTH
          ? 'ดูยอด Shot ปัจจุบันเทียบอายุมาตรฐาน (Limit), รอบเจียรสะสม (0/4) และจำนวนสต็อกคงเหลือจริง (EA)'
          : isKO
          ? '현재 타수/수명 한계, 누적 연마 횟수(0/4), 현재 부품 재고(EA)를 한눈에 확인합니다.'
          : 'Shows current shots vs life limit, regrind cycle count, and live warehouse Parts Stock.'
      },
      {
        num: 3,
        accent: 'sky',
        label: isTH ? 'เลขช็อตหน้าเครื่อง (LIVE / กรอกเอง) & ช็อตใช้งาน' : isKO ? '설비 타수 (실시간 / 수동) & 사용 타수' : 'Machine Shot (LIVE / Manual) & Used Shot',
        description: isTH
          ? 'ดึงค่าสดจากเครื่อง PLC อัตโนมัติ (ปุ่มเขียว) หรือสลับเป็นกรอกเอง พร้อมแก้ไขยอดช็อตใช้งานรอบนี้ได้'
          : isKO
          ? 'PLC 실시간 타수 자동 불러오기 또는 수동 입력을 전환하고 이번 사용 타수를 확인·수정합니다.'
          : 'Auto-captures live PLC shot count or switches to Manual typing with Used Shot override.'
      },
      {
        num: 4,
        accent: 'amber',
        label: isTH ? 'การ์ดเลือกประเภทงาน 6 สี *' : isKO ? '6색 작업 유형 선택 카드 *' : '6 Color-Coded Action Cards *',
        description: isTH
          ? 'กดเลือก 1 การ์ดให้ตรงหน้างาน: เปลี่ยนใหม่ / ใส่อะไหล่เจียร / ส่งเจียร / แจ้งชำรุด / ปรับตั้ง / ลงย้อนหลัง (ลองคลิกที่ภาพตัวอย่างได้)'
          : isKO
          ? '실제 작업에 맞는 카드를 선택하세요: 신품교체 / 연마품 / 연마의뢰 / 파손 / 점검 / 소급입력 (미리보기 클릭 가능)'
          : 'Pick the matching job card: New Part, Reground Installed, Regrind, Broken, Inspect, or Retroactive Log.'
      },
      {
        num: 5,
        accent: 'teal',
        label: isTH
          ? 'ช่องจำนวน / Lot / Serial (หรือระยะเจียร & แผ่นชิม)'
          : isKO
          ? '수량 / Lot / 시리얼 (또는 연마량 & 심 두께)'
          : 'Qty / Lot / Serial & Stock (or Grind/Shim)',
        description: isTH
          ? 'ระบุจำนวนชิ้น (EA), Lot และ Serial พร้อมดูยอดตัดสต็อกอัตโนมัติ (หากเลือกส่งเจียร ช่องนี้จะเปลี่ยนเป็นระยะเจียร mm)'
          : isKO
          ? '수량(EA), Lot, 시리얼과 자동 재고 차감을 확인합니다. (연마 선택 시 연마 깊이·심 두께 입력창으로 전환)'
          : 'Enter Qty, Lot, and Serial with live stock deduction preview (switches to Grind/Shim mm on Regrind).'
      },
      {
        num: 6,
        accent: 'indigo',
        label: isTH ? 'ช่างซ่อมผู้บันทึก * และ วัน-เวลา (เวลาไทย)' : isKO ? '작업자 * 및 작업 일시' : 'Technician Name * & Date-Time',
        description: isTH
          ? 'ต้องระบุชื่อช่างผู้ดำเนินการทุกครั้ง (ระบบใส่เวลาปัจจุบันให้พร้อมแก้ไขกรณีลงย้อนหลัง)'
          : isKO
          ? '작업자 성명을 필수로 입력합니다. 시간은 자동 입력되며 소급 기록 시 변경 가능합니다.'
          : 'Required technician name plus auto-filled timestamp (editable for retroactive entries).'
      },
      {
        num: 7,
        accent: 'blue',
        label: isTH ? 'ช่องหมายเหตุเพิ่มเติม (ไม่บังคับ)' : isKO ? '추가 비고 (선택 사항)' : 'Additional Remarks (Optional)',
        description: isTH
          ? 'พิมพ์อาการเสีย สาเหตุการเปลี่ยน หรือข้อความส่งต่อกะถัดไป (เว้นว่างได้)'
          : isKO
          ? '파손 원인, 특이사항 또는 다음 교대조 전달 메모를 기록합니다.'
          : 'Note failure symptoms, root cause, or handoff comments for the next shift.'
      },
      {
        num: 8,
        accent: 'rose',
        label: isTH ? 'แนบรูปถ่ายความเสียหาย / หลักฐานงานซ่อม' : isKO ? '파손 사진 / 작업 증빙 첨부' : 'Camera / PC Photo Evidence',
        description: isTH
          ? 'กดปุ่มสีแดงเพื่อเปิดกล้องมือถือถ่ายทันที หรือปุ่มสีน้ำเงินเพื่อเลือกไฟล์ภาพจากเครื่อง เปิดดูย้อนหลังใน Master Log ได้'
          : isKO
          ? '적색 버튼으로 모바일 카메라 즉시 촬영, 청색 버튼으로 PC 파일 첨부 후 마스터 이력에서 열람합니다.'
          : 'Tap Red to shoot directly with mobile camera or Blue to upload from PC; viewable later in Master Log.'
      },
      {
        num: 9,
        accent: 'amber',
        label: isTH ? 'ประวัติเชื่อมโยงย้อนหลัง (เฉพาะจุด / ทั้ง Stage)' : isKO ? '연결된 과거 이력 (해당 위치 / 스테이지 전체)' : 'Linked History Drawer',
        description: isTH
          ? 'กดดู Log เก่า ค้นหา แก้ไข หรือลบรายการเดิมของตำแหน่งนี้หรือทั้ง Stage ได้ทันทีโดยไม่ต้องปิดหน้าต่าง'
          : isKO
          ? '팝업을 닫지 않고도 해당 위치 또는 스테이지의 이전 작업 이력을 검색·수정·삭제할 수 있습니다.'
          : 'Inspect, search, edit, or delete prior records for this pin or stage without leaving the popup.'
      },
      {
        num: 10,
        accent: 'emerald',
        label: isTH ? 'ปุ่มสีเขียว "บันทึกข้อมูลและเชื่อมโยงประวัติ"' : isKO ? '녹색 저장 버튼 (이력 연동 저장)' : 'Bright Green Save Button',
        description: isTH
          ? 'กดเพื่อบันทึกทุกตำแหน่งที่เลือกพร้อมกัน อัปเดตสีบนผัง 2D ตัดสต็อกคลัง และลงตาราง Master Log ทันที'
          : isKO
          ? '선택된 모든 위치를 한 번에 저장하고 2D 도면 상태 색상, 부품 재고 및 마스터 이력을 즉시 갱신합니다.'
          : 'Saves all selected pins at once, updates 2D socket colors, deducts stock, and writes Master Log.'
      }
    ],
    [isTH, isKO]
  );

  const layoutCallouts: GuideCallout[] = useMemo(
    () => [
      {
        num: 1,
        accent: 'blue',
        label: isTH ? 'สลับมุมมอง 2D / Master Log / คู่มือ' : isKO ? '2D 도면 / 마스터 이력 / 매뉴얼 전환' : 'View Switcher & Guide Button',
        description: isTH
          ? 'สลับดูผังแม่พิมพ์ 2D, ตารางประวัติการเปลี่ยนทั้งหมด และปุ่มเปิดหน้าคู่มือนี้ได้จากมุมขวาบน'
          : isKO
          ? '우측 상단에서 2D 금형 도면, 마스터 이력 테이블 및 사용자 매뉴얼로 빠르게 이동합니다.'
          : 'Switch between 2D Die Layout, Master Log table, and this Operator Guide anytime.'
      },
      {
        num: 2,
        accent: 'emerald',
        label: isTH ? 'แถบเลือกไลน์ผลิต (E1 - E5) & ตัวเลขสรุปสี' : isKO ? '생산 라인 선택 (E1~E5) & 상태 요약' : 'Production Line Selector & Counters',
        description: isTH
          ? 'กดเลือกไลน์ที่ต้องการเปลี่ยนอะไหล่ พร้อมแสดงจำนวนจุด ปกติ (เขียว) · เตือน (เหลือง) · ชำรุด (แดง)'
          : isKO
          ? '작업할 생산 라인을 선택하고 정상(녹색)·주의(황색)·파손(적색) 핀 수량을 확인합니다.'
          : 'Pick the target line (E1–E5) and monitor real-time Normal, Warning, and Broken socket counts.'
      },
      {
        num: 3,
        accent: 'sky',
        label: isTH ? 'ค้นหาตำแหน่ง / กรอง Stage / ล้างที่เลือก' : isKO ? '검색 / 스테이지 필터 / 선택 해제' : 'Search, Stage Filter & Clear',
        description: isTH
          ? 'พิมพ์ค้นหาเบอร์รูหรือชื่อพั้นซ์ กรองดูเฉพาะ Stage หรือกดล้างตำแหน่งที่เลือกทั้งหมดในคลิกเดียว'
          : isKO
          ? '핀 번호·부품명 검색, 스테이지 필터링, 또는 선택된 위치를 한 번에 초기화합니다.'
          : 'Search pin IDs, filter by Stage or health status, or clear all currently selected pins.'
      },
      {
        num: 4,
        accent: 'amber',
        label: isTH ? 'ปุ่มเปลี่ยน/เจียรยกบล็อค (Swap Entire Stage)' : isKO ? '스테이지 일괄 교체/연마 (Swap Stage)' : 'Swap Entire Stage Button',
        description: isTH
          ? 'ใช้เมื่อถอดแม่พิมพ์ทั้งบล็อค Stage ไปเจียรลับคมหรือเปลี่ยนยกชุด (เช่น 180 ตำแหน่งพร้อมกัน)'
          : isKO
          ? '스테이지 블록 전체(예: 180개 위치)를 한 번에 연마 또는 교체할 때 사용합니다.'
          : 'Replaces or sends an entire die stage block (e.g., all 180 pins) to regrind in one step.'
      },
      {
        num: 5,
        accent: 'indigo',
        label: isTH ? 'แผ่นเพลทแม่พิมพ์มุมลึก 85° (เลือกหลายจุดอัตโนมัติ)' : isKO ? '85° 금형 블록 플레이트 (다중 선택 기본)' : '85° Die Block Plate (Always Multi-Select)',
        description: isTH
          ? 'กดจิ้มที่รูหมายเลขได้ทันที 1 จุด หรือหลายจุดพร้อมกัน รูที่เลือกจะมีกรอบสีน้ำเงินและเครื่องหมาย ✓'
          : isKO
          ? '1개 또는 여러 위치를 바로 클릭하여 다중 선택할 수 있으며 파란색 테두리와 ✓ 표시가 나타납니다.'
          : 'Click 1 or multiple sockets immediately—selected holes light up with a blue ring and ✓.'
      },
      {
        num: 6,
        accent: 'emerald',
        label: isTH ? 'แถบสีเขียวด้านล่าง "บันทึกเปลี่ยนอะไหล่ (N ตำแหน่ง)"' : isKO ? '하단 녹색 바 "부품 교체 저장 (N개 위치)"' : 'Floating Green Save Action Bar',
        description: isTH
          ? 'เมื่อเลือกครบแล้ว กดปุ่มสีเขียวสว่างนี้เพื่อเปิด Popup บันทึกข้อมูล (ทั้งกรณี 1 จุด หรือหลายจุด)'
          : isKO
          ? '위치 선택 후 하단 밝은 녹색 버튼을 눌러 교체 기록 팝업을 엽니다.'
          : 'Once 1 or more pins are chosen, click this bright green bar to open the Recording Popup.'
      }
    ],
    [isTH, isKO]
  );

  // Filter visibility across Popup and 2D Layout
  const modulesMeta = useMemo(
    () => [
      { id: 'mod-popup', cat: 'POPUP' as const, keywords: 'popup save shot regrind broken stock camera photo บันทึก เจียร ชำรุด สต็อก รูป 팝업 저장 타수 연마 파손 재고 사진' },
      { id: 'mod-layout', cat: 'LAYOUT' as const, keywords: '2d layout multi select pin stage swap ผัง แม่พิมพ์ หลายตำแหน่ง ยกบล็อค 도면 다중 선택 위치 일괄 교체 스테이지' }
    ],
    []
  );

  const visibleModuleIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return new Set(
      modulesMeta
        .filter(m => {
          if (!q) return m.cat === selectedCategory;
          const relatedCallouts = m.cat === 'POPUP' ? popupCallouts : layoutCallouts;
          const inCallouts = relatedCallouts.some(
            c => c.label.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
          );
          return m.keywords.includes(q) || inCallouts;
        })
        .map(m => m.id)
    );
  }, [selectedCategory, searchQuery, modulesMeta, popupCallouts, layoutCallouts]);

  const popupActionMiniCards = useMemo(
    () => [
      {
        id: 'REPLACE_NEW' as const,
        title: isTH ? 'เปลี่ยนอะไหล่ใหม่' : isKO ? '신품 교체' : 'Replace New',
        sub: isTH ? 'รีเซ็ต 0 · ตัดสต็อก' : isKO ? '0 리셋 · 재고차감' : 'Reset 0 · -Stock',
        icon: Wrench,
        activeCls: 'border-emerald-400 bg-emerald-950/60 text-emerald-200',
        idleCls: 'border-white/10 bg-black/40 text-slate-300',
        iconCls: 'text-emerald-400'
      },
      {
        id: 'INSTALL_REGROUND' as const,
        title: isTH ? 'ใส่อะไหล่เจียรแล้ว' : isKO ? '연마품 장착' : 'Install Reground',
        sub: isTH ? 'ใส่ชิ้นสำรองลับคม' : isKO ? '연마 예비품 장착' : 'Re-sharpened spare',
        icon: RefreshCw,
        activeCls: 'border-teal-400 bg-teal-950/60 text-teal-200',
        idleCls: 'border-white/10 bg-black/40 text-slate-300',
        iconCls: 'text-teal-400'
      },
      {
        id: 'REGRIND' as const,
        title: isTH ? 'ส่งเจียรลับคม' : isKO ? '연마 의뢰' : 'Send Regrind',
        sub: isTH ? '+1 รอบเจียร & คิว' : isKO ? '+1 연마 & 티켓' : '+1 Grind & Ticket',
        icon: RotateCcw,
        activeCls: 'border-amber-400 bg-amber-950/60 text-amber-200',
        idleCls: 'border-white/10 bg-black/40 text-slate-300',
        iconCls: 'text-amber-400'
      },
      {
        id: 'BROKEN' as const,
        title: isTH ? 'แจ้งชำรุด (Broken)' : isKO ? '파손 알림' : 'Broken Alert',
        sub: isTH ? 'ขึ้นแดง · ตัดสต็อก' : isKO ? '적색경고 · 차감' : 'Flag Red · -Stock',
        icon: AlertOctagon,
        activeCls: 'border-rose-400 bg-rose-950/60 text-rose-200',
        idleCls: 'border-white/10 bg-black/40 text-slate-300',
        iconCls: 'text-rose-400'
      },
      {
        id: 'INSPECT_ADJUST' as const,
        title: isTH ? 'ปรับตั้ง / ตรวจสอบ' : isKO ? '조정 / 점검' : 'Inspect / Adjust',
        sub: isTH ? 'เช็คระยะ ไม่รีเซ็ต' : isKO ? '점검 · 타수유지' : 'Keep live shots',
        icon: Sliders,
        activeCls: 'border-sky-400 bg-sky-950/60 text-sky-200',
        idleCls: 'border-white/10 bg-black/40 text-slate-300',
        iconCls: 'text-sky-400'
      },
      {
        id: 'RETROACTIVE_LOG' as const,
        title: isTH ? 'บันทึกประวัติย้อนหลัง' : isKO ? '소급 이력 등록' : 'Retroactive Log',
        sub: isTH ? 'ลง Log ไม่ทับค่าสด' : isKO ? '과거 기록 · 미덮어씀' : 'Log past date/time',
        icon: History,
        activeCls: 'border-indigo-400 bg-indigo-950/60 text-indigo-200',
        idleCls: 'border-white/10 bg-black/40 text-slate-300',
        iconCls: 'text-indigo-400'
      }
    ],
    [isTH, isKO]
  );

  return (
    <div className="space-y-4 animate-fadeIn pb-10 w-full text-slate-100">
      {/* 1. Compact Header + Filter Tabs + Search */}
      <div className="liquid-glass-card rounded-2xl lg:rounded-3xl p-4 sm:p-5 border border-white/10 shadow-2xl space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-400/60 flex items-center justify-center shadow-[0_0_16px_rgba(16,185,129,0.25)]">
              <BookOpen className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                {isTH
                  ? 'คู่มือภาพการใช้งานระบบ (Visual Operator Guide)'
                  : isKO
                  ? '시각적 현장 매뉴얼 (Visual Operator Guide)'
                  : 'Visual Annotated Operator Guide'}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {isTH
                  ? 'แสดงตัวอย่างหน้าจอจริงพร้อมเส้นโยงชี้จุดอธิบายทุกช่อง ชี้เมาส์หรือแตะเลข 1–10 เพื่อดูตำแหน่งตรงกันทันที'
                  : isKO
                  ? '실제 화면 예시와 번호 지시선을 통해 각 입력 항목의 역할을 한눈에 확인하세요.'
                  : 'Annotated live UI blueprints with leader lines pointing to every button, field, and status box.'}
              </p>
            </div>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('replacement-entry')}
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black border-2 border-emerald-200 flex items-center gap-2 shadow-[0_0_18px_rgba(16,185,129,0.4)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <GridIcon className="w-4 h-4 stroke-[2.5]" />
              <span>{isTH ? 'ไปหน้าผัง 2D ทันที' : isKO ? '2D 도면 바로가기' : 'Open 2D Layout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map(cat => {
              const CIcon = cat.icon;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border ${
                    active
                      ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-md'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white border-white/10'
                  }`}
                >
                  <CIcon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[210px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={
                isTH
                  ? 'ค้นหา: ช็อต, เจียร, สต็อก, รูป, ยกบล็อค...'
                  : isKO
                  ? '검색: 타수, 연마, 재고, 사진...'
                  : 'Search: Shot, Regrind, Stock, Photo...'
              }
              className="w-full bg-black/50 border border-white/20 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODULE 1: RECORDING POPUP ANATOMY (PRIMARY HERO BLUEPRINT)           */}
      {/* ===================================================================== */}
      {visibleModuleIds.has('mod-popup') && (
        <AnnotatedModuleCard
          moduleId="mod-popup"
          badge={isTH ? '1. หน้าต่างบันทึกข้อมูล (POPUP)' : isKO ? '1. 교체/수리 기록 팝업' : '1. RECORDING POPUP'}
          title={
            isTH
              ? 'ตัวอย่างหน้าต่างบันทึกเปลี่ยน / ซ่อมบำรุงอะไหล่ (ชี้จุด 01–10)'
              : isKO
              ? '부품 교체/수리 기록 팝업 상세 안내 (항목 01~10)'
              : 'Replacement & Maintenance Popup Blueprint (Callouts 01–10)'
          }
          summary={
            isTH
              ? 'ใช้บันทึกทุกครั้งหลังเลือกตำแหน่งบนผัง 2D'
              : isKO
              ? '2D 도면에서 위치 선택 후 저장하는 핵심 화면'
              : 'Opened after picking 1 or more pins on 2D Layout'
          }
          icon={Wrench}
          accent="emerald"
          callouts={popupCallouts}
          proTip={
            isTH
              ? 'เคล็ดลับ: ช่องที่มีเครื่องหมาย * (ประเภทงาน และ ช่างซ่อม) จำเป็นต้องเลือก/กรอกก่อนกดบันทึก ส่วนหมายเหตุและรูปถ่ายไม่บังคับ'
              : isKO
              ? '팁: * 표시된 항목(작업 유형 및 작업자 성명)은 필수 입력이며, 비고와 사진은 선택 사항입니다.'
              : 'Tip: Action Type and Technician (*) are required before saving; Remarks and Photos are optional.'
          }
          targetRoute="replacement-entry"
          targetButtonLabel={isTH ? 'เปิดหน้าผัง 2D เพื่อลองใช้งาน' : isKO ? '2D 도면 열기' : 'Open 2D Layout'}
          onNavigate={onNavigate}
          languageKey={language}
          interactiveHint={isTH ? 'ชี้/คลิกเลขเพื่อไฮไลต์กรอบ' : isKO ? '번호 클릭/호버로 강조' : 'Hover or click numbers'}
          renderMockup={({ wrapProps, Pin }) => (
            <div className="rounded-2xl bg-[#0e1420] border border-white/15 p-3 space-y-2.5 text-[11px] shadow-xl">
              {/* Mockup Modal Title Bar */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-emerald-950/90 border border-emerald-400/60 flex items-center justify-center shrink-0">
                    <Wrench className="w-3.5 h-3.5 text-emerald-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-black text-white text-xs truncate">
                        {isTH ? 'บันทึกเปลี่ยน / ซ่อมบำรุงอะไหล่แม่พิมพ์' : isKO ? '금형 부품 교체 / 수리 기록' : 'Record Part Replacement'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/40 font-mono text-[9px] font-bold">
                        Line E1
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-mono text-[9px] font-bold">
                        {isTH ? '2 ตำแหน่ง' : isKO ? '2개 위치' : '2 Pins'}
                      </span>
                    </div>
                    <div className="text-[9.5px] font-mono text-slate-400 truncate">
                      BURRING PUNCH (Ø7) · BURRING · E1-DWG-PB-004
                    </div>
                  </div>
                </div>
                <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-slate-400">
                  <X className="w-3 h-3" />
                </span>
              </div>

              {/* 01. Selected Pin Chips */}
              <div {...wrapProps(1, 'rounded-xl bg-black/45 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-2')}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-blue-950/80 border border-blue-400/50 text-blue-200 font-mono text-[10px] font-bold inline-flex items-center gap-1">
                    No. 9 (Col 9, 1st) <X className="w-2.5 h-2.5 opacity-70" />
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-950/80 border border-blue-400/50 text-blue-200 font-mono text-[10px] font-bold inline-flex items-center gap-1">
                    No. 10 (Col 10, 1st) <X className="w-2.5 h-2.5 opacity-70" />
                  </span>
                </div>
                <Pin n={1} />
              </div>

              {/* 02. Telemetry & Stock Bar */}
              <div {...wrapProps(2, 'rounded-xl bg-black/45 border border-white/10 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]')}>
                <div className="flex flex-wrap items-center gap-2 text-slate-300">
                  <span>
                    {isTH ? 'อายุ:' : isKO ? '수명:' : 'Life:'}{' '}
                    <b className="text-white tabular-nums">45 / 1,500,000</b>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    {isTH ? 'เจียร:' : isKO ? '연마:' : 'Grind:'} <b className="text-amber-300">0/4</b>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-emerald-300 font-bold">Parts Stock: 180 EA</span>
                </div>
                <Pin n={2} />
              </div>

              {/* 03. Machine Shot Capture */}
              <div {...wrapProps(3, 'rounded-xl bg-blue-950/25 border border-blue-400/40 p-2.5 space-y-2')}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-blue-200 text-[10.5px]">
                    <Gauge className="w-3.5 h-3.5 text-blue-400" />
                    <span>{isTH ? 'เลขช็อตหน้าเครื่อง (Machine Shot)' : isKO ? '설비 타수 (Machine Shot)' : 'Machine Shot'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-400 text-slate-950 font-black text-[9.5px]">
                      {isTH ? 'ดึงค่าสด LIVE' : isKO ? '실시간' : 'LIVE'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 text-slate-300 text-[9.5px]">
                      {isTH ? 'กรอกเอง' : isKO ? '수동' : 'Manual'}
                    </span>
                    <Pin n={3} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-black/50 border border-white/15 px-2.5 py-1.5 font-mono text-sm font-black text-white tabular-nums">
                    45
                  </div>
                  <div className="rounded-lg bg-black/50 border border-white/10 px-2.5 py-1 flex items-center justify-between">
                    <div>
                      <div className="text-[9px] text-slate-400">{isTH ? 'ช็อตใช้งานรอบนี้' : isKO ? '사용 타수' : 'Used Shot'}</div>
                      <div className="font-mono text-xs font-black text-emerald-300 tabular-nums">45</div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] text-slate-300">
                      {isTH ? 'แก้ไข' : isKO ? '수정' : 'Edit'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 04. 6 Color-Coded Action Cards (Interactive inside Preview!) */}
              <div {...wrapProps(4, 'rounded-xl border border-white/10 bg-black/25 p-2 space-y-1.5')}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 text-[10.5px]">
                    {isTH ? 'เลือกประเภทงาน * (ลองกดสลับดูในตัวอย่างได้)' : isKO ? '작업 유형 선택 * (클릭 가능)' : 'Action Type * (Click to preview)'}
                  </span>
                  <Pin n={4} />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {popupActionMiniCards.map(card => {
                    const AIcon = card.icon;
                    const isPicked = previewPopupAction === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setPreviewPopupAction(card.id);
                        }}
                        className={`text-left rounded-lg border p-1.5 transition-all cursor-pointer ${
                          isPicked ? `${card.activeCls} ring-1 ring-white/40` : `${card.idleCls} hover:border-white/25`
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <AIcon className={`w-3 h-3 ${card.iconCls}`} />
                          {isPicked && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="font-bold text-[10px] leading-tight mt-1 truncate">{card.title}</div>
                        <div className="text-[8.5px] opacity-80 leading-tight truncate">{card.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 05. Qty / Lot / Serial OR Regrind Params */}
              <div {...wrapProps(5, 'rounded-xl bg-black/45 border border-white/10 p-2 flex items-center justify-between gap-2')}>
                {previewPopupAction === 'REGRIND' ? (
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    <div className="rounded-lg bg-amber-950/40 border border-amber-400/40 px-2 py-1">
                      <div className="text-[9px] text-amber-300">{isTH ? 'ระยะเจียรออก (mm)' : isKO ? '연마 깊이 (mm)' : 'Grind Depth (mm)'}</div>
                      <div className="font-mono font-bold text-white">0.15 mm</div>
                    </div>
                    <div className="rounded-lg bg-amber-950/40 border border-amber-400/40 px-2 py-1">
                      <div className="text-[9px] text-amber-300">{isTH ? 'แผ่นชิมเสริม (mm)' : isKO ? '심 두께 (mm)' : 'Shim Thickness (mm)'}</div>
                      <div className="font-mono font-bold text-white">0.15 mm</div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 flex-1">
                    <div className="rounded-lg bg-black/60 border border-white/15 px-2 py-1">
                      <div className="text-[8.5px] text-slate-400">{isTH ? 'จำนวน' : isKO ? '수량' : 'Qty'}</div>
                      <div className="font-mono font-bold text-white">2 EA</div>
                    </div>
                    <div className="rounded-lg bg-black/60 border border-white/15 px-2 py-1">
                      <div className="text-[8.5px] text-slate-400">Lot</div>
                      <div className="font-mono text-slate-300">LOT-26-01</div>
                    </div>
                    <div className="rounded-lg bg-black/60 border border-white/15 px-2 py-1">
                      <div className="text-[8.5px] text-slate-400">Serial</div>
                      <div className="font-mono text-slate-300">SN-001</div>
                    </div>
                    <div className="rounded-lg bg-emerald-950/60 border border-emerald-400/40 px-2 py-1 ml-auto">
                      <div className="text-[9.5px] font-bold text-emerald-300">
                        {isTH ? 'ตัดสต็อกอัตโนมัติ (-2 EA)' : isKO ? '자동 재고 차감 (-2 EA)' : 'Auto Stock (-2 EA)'}
                      </div>
                      <div className="text-[8.5px] text-slate-300 font-mono">180 → 178 EA</div>
                    </div>
                  </div>
                )}
                <Pin n={5} />
              </div>

              {/* 06. Technician & Date/Time */}
              <div {...wrapProps(6, 'rounded-xl bg-black/40 border border-white/10 p-2 flex items-center justify-between gap-2')}>
                <div className="grid grid-cols-2 gap-2 flex-1">
                  <div className="rounded-lg bg-black/50 border border-white/15 px-2 py-1.5 flex items-center gap-1.5 text-slate-300">
                    <User className="w-3 h-3 text-indigo-400 shrink-0" />
                    <span className="truncate">{isTH ? 'ช่างสมชาย (ผู้บันทึก) *' : isKO ? '김철수 (작업자) *' : 'Technician Name *'}</span>
                  </div>
                  <div className="rounded-lg bg-black/50 border border-white/15 px-2 py-1.5 flex items-center gap-1.5 font-mono text-slate-300 text-[10px]">
                    <Clock className="w-3 h-3 text-indigo-400 shrink-0" />
                    <span className="truncate">12/07/2026 10:29</span>
                  </div>
                </div>
                <Pin n={6} />
              </div>

              {/* 07. Remarks */}
              <div {...wrapProps(7, 'rounded-xl bg-black/40 border border-white/15 px-2.5 py-1.5 flex items-center justify-between gap-2 text-slate-400')}>
                <span className="truncate">
                  {isTH ? 'หมายเหตุเพิ่มเติม: เช่น ปลายพั้นซ์บิ่นหลังรันงาน...' : isKO ? '추가 비고: 팁 마모로 인한 교체...' : 'Remarks: Optional handoff notes...'}
                </span>
                <Pin n={7} />
              </div>

              {/* 08. Photo Evidence */}
              <div {...wrapProps(8, 'rounded-xl bg-black/35 border border-dashed border-white/20 px-2.5 py-2 flex items-center justify-between gap-2')}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] inline-flex items-center gap-1">
                    <Camera className="w-3 h-3" />
                    {isTH ? 'ถ่ายรูปทันที (กล้อง)' : isKO ? '카메라 촬영' : 'Camera Shoot'}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] inline-flex items-center gap-1">
                    <UploadCloud className="w-3 h-3" />
                    {isTH ? 'เลือกจากคลัง / PC' : isKO ? '파일 업로드' : 'Upload File'}
                  </span>
                </div>
                <Pin n={8} />
              </div>

              {/* 09. Linked History Drawer */}
              <div {...wrapProps(9, 'rounded-xl bg-black/45 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-2')}>
                <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                  <History className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isTH ? 'ประวัติเชื่อมโยงย้อนหลัง (ดู/แก้ไข/ลบ)' : isKO ? '연결 이력 조회/수정/삭제' : 'Linked History Drawer'}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </div>
                <Pin n={9} />
              </div>

              {/* 10. Save Footer */}
              <div {...wrapProps(10, 'pt-1 flex items-center justify-end gap-2')}>
                <span className="px-3 py-1.5 rounded-lg bg-white/10 text-slate-300 font-bold">
                  {isTH ? 'ยกเลิก' : isKO ? '취소' : 'Cancel'}
                </span>
                <span className="px-4 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black border border-emerald-200 inline-flex items-center gap-1.5 shadow-[0_0_16px_rgba(16,185,129,0.45)]">
                  <Save className="w-3.5 h-3.5" />
                  {isTH ? 'บันทึกข้อมูลและเชื่อมโยงประวัติ' : isKO ? '저장 및 이력 연동' : 'Save & Link History'}
                </span>
                <Pin n={10} />
              </div>
            </div>
          )}
        />
      )}

      {/* ===================================================================== */}
      {/* MODULE 2: 2D DIE LAYOUT & ALWAYS-ON MULTI-SELECT                      */}
      {/* ===================================================================== */}
      {visibleModuleIds.has('mod-layout') && (
        <AnnotatedModuleCard
          moduleId="mod-layout"
          badge={isTH ? '2. ผังแม่พิมพ์ 2D' : isKO ? '2. 2D 금형 도면' : '2. 2D DIE LAYOUT'}
          title={
            isTH
              ? 'ตัวอย่างหน้าผัง 2D แม่พิมพ์ & การเลือกหลายตำแหน่ง (ชี้จุด 01–06)'
              : isKO
              ? '2D 금형 블록 도면 및 다중 선택 방법 (항목 01~06)'
              : '2D Die Plate Matrix & Multi-Select Guide (Callouts 01–06)'
          }
          summary={
            isTH
              ? 'จิ้มเลือก 1 จุด หรือหลายจุดได้ทันทีโดยไม่ต้องสลับโหมด'
              : isKO
              ? '모드 전환 없이 1개 또는 여러 위치를 바로 선택'
              : 'Click 1 or multiple sockets immediately without toggling'
          }
          icon={GridIcon}
          accent="blue"
          callouts={layoutCallouts}
          proTip={
            isTH
              ? 'หากจิ้มผิดตำแหน่ง กดซ้ำที่วงกลมเดิมเพื่อเอาเครื่องหมาย ✓ ออก หรือกด "ล้างการเลือก" ได้ทันที'
              : isKO
              ? '잘못 선택한 위치는 다시 클릭하여 해제하거나 "선택 초기화" 버튼을 누르세요.'
              : 'Click any selected socket again to deselect it, or use Clear Selection anytime.'
          }
          targetRoute="replacement-entry"
          targetButtonLabel={isTH ? 'ไปหน้าผัง 2D' : isKO ? '2D 도면 열기' : 'Open 2D Layout'}
          onNavigate={onNavigate}
          languageKey={language}
          renderMockup={({ wrapProps, Pin }) => (
            <div className="rounded-2xl bg-[#0e1420] border border-white/15 p-3 space-y-2.5 text-[11px] shadow-xl">
              {/* 01. Mode Toggle */}
              <div {...wrapProps(1, 'rounded-xl bg-black/45 border border-white/10 p-2 flex items-center justify-between gap-2')}>
                <span className="font-black text-white text-xs">DIE STAGES 2D MATRIX</span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-1 rounded-lg bg-blue-500 text-white font-bold text-[10px]">2D LAYOUT</span>
                  <span className="px-2 py-1 rounded-lg bg-white/10 text-slate-300 text-[10px]">MASTER LOG (4)</span>
                  <span className="px-2 py-1 rounded-lg bg-emerald-950/80 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold">
                    {isTH ? 'คู่มือ' : isKO ? '매뉴얼' : 'Guide'}
                  </span>
                  <Pin n={1} />
                </div>
              </div>

              {/* 02. Line Bar & Health Counters */}
              <div {...wrapProps(2, 'rounded-xl bg-black/45 border border-white/10 p-2 flex flex-wrap items-center justify-between gap-2')}>
                <div className="flex items-center gap-1">
                  <span className="px-2 py-0.5 rounded bg-blue-500 text-white font-bold text-[10px]">E1</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[10px]">E2</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[10px]">E3</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[10px]">E4</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[9.5px]">
                  <span className="text-emerald-300 font-bold">● NORMAL: 1775</span>
                  <span className="text-amber-300 font-bold">● WARN: 3</span>
                  <span className="text-rose-400 font-bold">● BROKEN: 2</span>
                  <Pin n={2} />
                </div>
              </div>

              {/* 03. Search + Filter + Clear */}
              <div {...wrapProps(3, 'rounded-xl bg-black/45 border border-white/10 p-2 flex items-center justify-between gap-2')}>
                <div className="flex items-center gap-1.5 flex-1">
                  <span className="px-2 py-1 rounded bg-black/60 border border-white/15 text-slate-400 flex-1 truncate text-[10px]">
                    {isTH ? 'ค้นหาเบอร์รู / ชื่อพั้นซ์...' : isKO ? '번호 / 부품명 검색...' : 'Search pin / punch...'}
                  </span>
                  <span className="px-2 py-1 rounded bg-black/60 border border-white/15 text-slate-300 text-[10px]">ALL 13 STAGES</span>
                  <span className="px-2 py-1 rounded bg-rose-950/60 border border-rose-400/40 text-rose-300 text-[10px] font-bold">
                    {isTH ? 'ล้าง (3)' : isKO ? '해제 (3)' : 'Clear (3)'}
                  </span>
                </div>
                <Pin n={3} />
              </div>

              {/* 04. Stage Header + Swap Entire Stage */}
              <div {...wrapProps(4, 'rounded-xl bg-black/45 border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2')}>
                <span className="font-black text-white">BURRING (180 POS)</span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-950/70 border border-amber-400/60 text-amber-200 font-bold text-[10px] inline-flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    {isTH ? 'เปลี่ยน/เจียรยกบล็อค' : isKO ? '스테이지 일괄 교체' : 'Swap Entire Stage'}
                  </span>
                  <Pin n={4} />
                </div>
              </div>

              {/* 05. 85° Die Block Plate with Circular Pin Sockets */}
              <div {...wrapProps(5, 'rounded-xl bg-gradient-to-b from-slate-800/70 to-slate-900/90 border border-slate-500/40 p-2.5 pb-4 shadow-[0_10px_0_#1e293b] space-y-2')}>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                  <span>BURRING DIE BLOCK PLATE · 85° DEPTH</span>
                  <Pin n={5} />
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 61, 62, 63, 64, 65, 66, 67, 68].map(n => {
                    const isPicked = n === 2 || n === 3 || n === 62;
                    const isWarn = n === 5;
                    const isBroken = n === 66;
                    return (
                      <div
                        key={n}
                        className={`relative h-7 rounded-full flex items-center justify-center font-mono text-[10px] font-black border-2 ${
                          isPicked
                            ? 'bg-emerald-500 text-slate-950 border-blue-400 ring-2 ring-blue-400/70'
                            : isBroken
                            ? 'bg-rose-600 text-white border-rose-300'
                            : isWarn
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-emerald-500/90 text-slate-950 border-emerald-300/70'
                        }`}
                      >
                        {n}
                        {isPicked && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-blue-500 text-white text-[8px] flex items-center justify-center border border-white">
                            ✓
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 06. Floating Bottom Save Bar */}
              <div {...wrapProps(6, 'rounded-xl bg-black/80 border border-emerald-400/60 px-3 py-2 flex items-center justify-between gap-2')}>
                <span className="text-emerald-300 font-bold text-[10.5px]">
                  {isTH ? 'เลือกแล้ว 3 ตำแหน่ง' : isKO ? '3개 위치 선택됨' : '3 Positions Selected'}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px] inline-flex items-center gap-1">
                    <Save className="w-3 h-3" />
                    {isTH ? 'บันทึกเปลี่ยนอะไหล่ (3)' : isKO ? '교체 저장 (3)' : 'Save Replacement (3)'}
                  </span>
                  <Pin n={6} />
                </div>
              </div>
            </div>
          )}
        />
      )}

      {/* Empty Search Fallback */}
      {visibleModuleIds.size === 0 && (
        <div className="liquid-glass-card rounded-2xl p-10 text-center border border-white/10 space-y-2">
          <p className="text-sm font-bold text-slate-300">
            {isTH
              ? 'ไม่พบหัวข้อคู่มือที่ตรงกับคำค้นหา'
              : isKO
              ? '검색어와 일치하는 매뉴얼 항목이 없습니다'
              : 'No guide topics match your search'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('POPUP');
            }}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
          >
            {isTH ? 'แสดงคู่มือ Popup' : isKO ? '팝업 매뉴얼 보기' : 'Show Popup Guide'}
          </button>
        </div>
      )}

      {/* Bottom Golden Rule Strip */}
      <div className="liquid-glass-card rounded-2xl p-4 border border-emerald-500/30 bg-emerald-950/20 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-emerald-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>
            <b className="text-white">
              {isTH ? 'กฎสำคัญหน้างาน: ' : isKO ? '현장 필수 수칙: ' : 'Shop-Floor Golden Rule: '}
            </b>
            {isTH
              ? 'ทุกครั้งที่เปลี่ยนอะไหล่หรือส่งเจียร ต้องเช็คเลข Shot เครื่อง + ระบุชื่อช่างก่อนกดปุ่มสีเขียวบันทึก เพื่อความแม่นยำของประวัติและสต็อกคลัง'
              : isKO
              ? '부품 교체 또는 연마 시 반드시 설비 타수와 작업자 이름을 확인한 후 녹색 저장 버튼을 눌러 재고와 이력을 정확히 유지하세요.'
              : 'Always confirm Machine Shot and Technician Name before clicking the green Save button.'}
          </span>
        </div>
      </div>
    </div>
  );
};
