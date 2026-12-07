import React from 'react';
import { ProductionLineId } from '../types';
import { InteractiveDieLayoutView } from './InteractiveDieLayoutView';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { useLanguage } from '../i18n';

interface ReplacementEntryViewProps {
  initialLineId?: ProductionLineId;
  onNavigate?: (route: string, lineId?: ProductionLineId) => void;
}

export const ReplacementEntryView: React.FC<ReplacementEntryViewProps> = ({
  initialLineId = 'E1',
  onNavigate
}) => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';

  return (
    <div className="w-full animate-fadeIn pb-6">
      <ErrorBoundary
        fallbackTitle={
          isTH
            ? 'เกิดข้อผิดพลาดในระบบจัดการเปลี่ยนอะไหล่แม่พิมพ์ (Die Layout & Part Replacement)'
            : isKO
            ? '금형 도면 및 부품 교체 관리 오류 (Die Layout & Part Replacement)'
            : 'Die Layout & Part Replacement System Error'
        }
      >
        <InteractiveDieLayoutView
          initialLineId={initialLineId}
          showLineSelector={true}
          onOpenGuide={onNavigate ? () => onNavigate('operator-guide') : undefined}
        />
      </ErrorBoundary>
    </div>
  );
};
