import type { UnifiedPartMasterRow } from '../views/PartMasterView';

export const CANONICAL_LINE_ORDER = [
  'E1',
  'E2',
  'E3 SLIT',
  'E3 WL+',
  'E3 New Cor',
  'E4',
  'E5',
] as const;

/**
 * Extracts active installed production lines for a part in canonical order.
 */
export function getPartApplicableLines(partRow: Partial<UnifiedPartMasterRow> | null | undefined): string[] {
  if (!partRow) return [];

  const linesFromQty: string[] = [];
  const qty = partRow.installQty;
  if (qty) {
    if ((qty.e1 || 0) > 0) linesFromQty.push('E1');
    if ((qty.e2 || 0) > 0) linesFromQty.push('E2');
    if ((qty.e3_1 || 0) > 0) linesFromQty.push('E3 SLIT');
    if ((qty.e3_2 || 0) > 0) linesFromQty.push('E3 WL+');
    if ((qty.e3_3 || 0) > 0) linesFromQty.push('E3 New Cor');
    if ((qty.e4 || 0) > 0) linesFromQty.push('E4');
    if ((qty.e5 || 0) > 0) linesFromQty.push('E5');
  }

  if (linesFromQty.length > 0) {
    return linesFromQty;
  }

  const rawLines = Array.isArray(partRow.applicableLines) ? partRow.applicableLines : [];
  return Array.from(new Set(rawLines.filter(Boolean)));
}

/**
 * Formats the scannable QR code text payload strictly as:
 * "<Part Name> <Line 1> <Line 2> ..."
 * Example: "PIERCE PUNCH (Ø5) E2 E4 E5"
 */
export function formatPartQrPayload(partRow: Partial<UnifiedPartMasterRow> | null | undefined): string {
  if (!partRow) return '';
  const partName = (partRow.partName || partRow.partCode || '').trim();
  const lines = getPartApplicableLines(partRow);
  return lines.length > 0 ? `${partName} ${lines.join(' ')}` : partName;
}
