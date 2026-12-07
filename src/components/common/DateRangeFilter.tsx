import React, { useState } from 'react';
import { Calendar, AlertCircle, X } from 'lucide-react';
import { useLanguage } from '../../i18n';

export interface DateRangeState {
  startDate: string; // YYYY-MM-DD or ''
  endDate: string;   // YYYY-MM-DD or ''
  isFiltered: boolean;
}

export interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startDate: string, endDate: string) => void;
  onReset?: () => void;
  maxDaysAllowed?: number; // Default 31
  isHmi?: boolean;
  className?: string;
  compact?: boolean;
}

/**
 * Format Date object to YYYY-MM-DD string format
 */
export const formatDateToYYYYMMDD = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Helper to check if a date string/ISO timestamp falls within start & end date range
 */
export const isDateInSelectedRange = (
  dateStr: string | undefined | null,
  startDateStr: string,
  endDateStr: string
): boolean => {
  if (!dateStr) return false;
  if (!startDateStr && !endDateStr) return true;

  try {
    let targetDateStr = dateStr;
    if (dateStr.includes('T')) {
      targetDateStr = dateStr.slice(0, 10);
    } else if (dateStr.length > 10) {
      targetDateStr = dateStr.slice(0, 10);
    }

    if (startDateStr && targetDateStr < startDateStr) return false;
    if (endDateStr && targetDateStr > endDateStr) return false;
    return true;
  } catch (err) {
    return true;
  }
};

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  startDate,
  endDate,
  onChangeRange,
  onReset,
  maxDaysAllowed = 31,
  isHmi = false,
  className = '',
  compact = false
}) => {
  const { language } = useLanguage();
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  const labels = {
    range: language === 'TH' ? 'ช่วงวันที่:' : language === 'KO' ? '기간:' : 'Date Range:',
    startTitle: language === 'TH' ? 'วันเริ่มต้น (Start Date)' : language === 'KO' ? '시작일' : 'Start Date',
    endTitle: language === 'TH' ? 'วันสิ้นสุด (End Date)' : language === 'KO' ? '종료일' : 'End Date',
    daysBadge: (count: number, max: number) =>
      language === 'TH'
        ? `${count} วัน (สูงสุด ${max})`
        : language === 'KO'
        ? `${count}일 (최대 ${max}일)`
        : `${count}d (max ${max})`,
    clearTitle: language === 'TH' ? 'ล้างช่วงวันที่' : language === 'KO' ? '기간 필터 초기화' : 'Clear Date Range',
    days7: language === 'TH' ? '7 วัน' : language === 'KO' ? '7일' : '7 Days',
    days30: language === 'TH' ? '30 วัน' : language === 'KO' ? '30일' : '30 Days',
    thisMonth: language === 'TH' ? 'เดือนนี้' : language === 'KO' ? '이번 달' : 'This Month',
    maxEndWarn: (max: number) =>
      language === 'TH'
        ? `จำกัดช่วงเวลาสูงสุดไม่เกิน ${max} วัน (ปรับวันสิ้นสุดอัตโนมัติ)`
        : language === 'KO'
        ? `최대 ${max}일까지만 조회할 수 있습니다 (종료일 자동 조정)`
        : `Maximum range is ${max} days (end date auto-adjusted)`,
    maxStartWarn: (max: number) =>
      language === 'TH'
        ? `จำกัดช่วงเวลาสูงสุดไม่เกิน ${max} วัน (ปรับวันเริ่มต้นอัตโนมัติ)`
        : language === 'KO'
        ? `최대 ${max}일까지만 조회할 수 있습니다 (시작일 자동 조정)`
        : `Maximum range is ${max} days (start date auto-adjusted)`
  };

  // Calculate selected duration in days
  const calculateDaysDiff = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = e.getTime() - s.getTime();
    if (isNaN(diffTime) || diffTime < 0) return 0;
    return Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const selectedDaysCount = calculateDaysDiff(startDate, endDate);

  // Validate & Cap range if user picks invalid dates
  const handleStartDateChange = (newStart: string) => {
    setWarningMsg(null);
    if (!newStart) {
      onChangeRange('', endDate);
      return;
    }

    if (endDate) {
      if (newStart > endDate) {
        // Automatically push end date to match start date
        onChangeRange(newStart, newStart);
        return;
      }
      const days = calculateDaysDiff(newStart, endDate);
      if (days > maxDaysAllowed) {
        // Auto cap end date to start date + maxDaysAllowed - 1
        const s = new Date(newStart);
        s.setDate(s.getDate() + (maxDaysAllowed - 1));
        const cappedEnd = formatDateToYYYYMMDD(s);
        onChangeRange(newStart, cappedEnd);
        setWarningMsg(labels.maxEndWarn(maxDaysAllowed));
        setTimeout(() => setWarningMsg(null), 4000);
        return;
      }
    }
    onChangeRange(newStart, endDate);
  };

  const handleEndDateChange = (newEnd: string) => {
    setWarningMsg(null);
    if (!newEnd) {
      onChangeRange(startDate, '');
      return;
    }

    if (startDate) {
      if (newEnd < startDate) {
        // Automatically push start date to match end date
        onChangeRange(newEnd, newEnd);
        return;
      }
      const days = calculateDaysDiff(startDate, newEnd);
      if (days > maxDaysAllowed) {
        // Auto cap start date to end date - (maxDaysAllowed - 1)
        const e = new Date(newEnd);
        e.setDate(e.getDate() - (maxDaysAllowed - 1));
        const cappedStart = formatDateToYYYYMMDD(e);
        onChangeRange(cappedStart, newEnd);
        setWarningMsg(labels.maxStartWarn(maxDaysAllowed));
        setTimeout(() => setWarningMsg(null), 4000);
        return;
      }
    }
    onChangeRange(startDate, newEnd);
  };

  // Preset Handlers
  const handlePresetDays = (days: number) => {
    setWarningMsg(null);
    const today = new Date();
    const start = new Date();
    start.setDate(today.getDate() - (days - 1));
    onChangeRange(formatDateToYYYYMMDD(start), formatDateToYYYYMMDD(today));
  };

  const handlePresetThisMonth = () => {
    setWarningMsg(null);
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    // Check if month length exceeds maxDaysAllowed
    const diffDays = Math.floor((lastDay.getTime() - firstDay.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays > maxDaysAllowed) {
      // cap to maxDaysAllowed
      const cappedLast = new Date(firstDay);
      cappedLast.setDate(firstDay.getDate() + (maxDaysAllowed - 1));
      onChangeRange(formatDateToYYYYMMDD(firstDay), formatDateToYYYYMMDD(cappedLast));
    } else {
      onChangeRange(formatDateToYYYYMMDD(firstDay), formatDateToYYYYMMDD(lastDay));
    }
  };

  const handleClear = () => {
    setWarningMsg(null);
    onChangeRange('', '');
    if (onReset) onReset();
  };

  const hasFilter = Boolean(startDate || endDate);

  return (
    <div className={`relative inline-flex flex-col gap-0.5 ${className}`}>
      {/* Date Range Control Toolbar */}
      <div className={`flex items-center gap-1 sm:gap-1.5 flex-wrap ${
        isHmi ? 'text-green-300' : 'text-slate-200'
      }`}>
        {/* Main Calendar Trigger & Quick Input Group */}
        <div className={`flex items-center gap-1.5 p-1 rounded-md border transition-all ${
          hasFilter
            ? isHmi
              ? 'bg-zinc-950 border-green-400 shadow-sm ring-1 ring-green-400/50'
              : 'bg-slate-950 border-cyan-400 shadow-sm ring-1 ring-cyan-400/50'
            : isHmi
            ? 'bg-zinc-900/90 border-zinc-700'
            : 'bg-slate-900/90 border-slate-600 hover:border-slate-500'
        }`}>
          <div className="flex items-center gap-1 px-1 py-0.5 text-xs font-mono font-bold">
            <Calendar className={`w-3.5 h-3.5 flex-shrink-0 ${
              hasFilter 
                ? isHmi ? 'text-green-300 animate-pulse' : 'text-cyan-300 animate-pulse'
                : 'text-white'
            }`} />
            <span className="hidden sm:inline font-thai text-[10.5px] text-white">{labels.range}</span>
          </div>

          {/* Start Date Input */}
          <div className="relative flex items-center">
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className={`bg-slate-900 border text-[11px] font-mono font-bold rounded px-1.5 py-0.5 outline-none transition-all h-7 [color-scheme:dark] ${
                isHmi
                  ? 'border-green-700 focus:border-green-400 text-green-300'
                  : 'border-slate-600 focus:border-cyan-400 text-white'
              }`}
              title={labels.startTitle}
            />
          </div>

          <span className="text-slate-400 text-[11px] font-mono font-bold">-</span>

          {/* End Date Input */}
          <div className="relative flex items-center">
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className={`bg-slate-900 border text-[11px] font-mono font-bold rounded px-1.5 py-0.5 outline-none transition-all h-7 [color-scheme:dark] ${
                isHmi
                  ? 'border-green-700 focus:border-green-400 text-green-300'
                  : 'border-slate-600 focus:border-cyan-400 text-white'
              }`}
              title={labels.endTitle}
            />
          </div>

          {/* Days Indicator Badge */}
          {hasFilter && selectedDaysCount > 0 && (
            <span className={`px-1.5 py-0 rounded text-[9.5px] font-mono font-bold border ${
              selectedDaysCount > maxDaysAllowed
                ? 'bg-rose-950 text-rose-300 border-rose-800'
                : isHmi
                ? 'bg-green-950 text-green-400 border-green-800'
                : 'bg-cyan-950 text-cyan-300 border-cyan-800'
            }`}>
              {labels.daysBadge(selectedDaysCount, maxDaysAllowed)}
            </span>
          )}

          {/* Quick Clear Button */}
          {hasFilter && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 hover:bg-slate-800 text-slate-400 hover:text-rose-400 rounded transition-colors cursor-pointer"
              title={labels.clearTitle}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Preset Buttons */}
        {!compact && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => handlePresetDays(7)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all border cursor-pointer ${
                selectedDaysCount === 7 && startDate && endDate
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm font-black'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'
              }`}
            >
              {labels.days7}
            </button>

            <button
              type="button"
              onClick={() => handlePresetDays(30)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all border cursor-pointer ${
                selectedDaysCount === 30 && startDate && endDate
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm font-black'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'
              }`}
            >
              {labels.days30}
            </button>

            <button
              type="button"
              onClick={handlePresetThisMonth}
              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all border bg-slate-950 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700 cursor-pointer"
            >
              {labels.thisMonth}
            </button>
          </div>
        )}
      </div>

      {/* Constraint Warning Toast */}
      {warningMsg && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/90 border border-amber-600/80 text-amber-300 rounded-lg text-[11px] font-thai animate-fade-in shadow-md">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <span>{warningMsg}</span>
        </div>
      )}
    </div>
  );
};
