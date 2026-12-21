import { SEVERITY_LABELS, type IncidentReport } from '../types';

export function formatIncidentWhatsAppMessage(inc: IncidentReport): string {
  const header =
    inc.severity === 'critical'
      ? '🚨 *بلاغ أمني عاجل — أهمية قصوى*'
      : inc.severity === 'high'
        ? '⚠️ *بلاغ أمني — أهمية عاجلة*'
        : '📋 *بلاغ / ملاحظة أمنية*';

  const lines: string[] = [
    header,
    `━━━━━━━━━━━━━━`,
    `📌 *العنوان:* ${inc.title}`,
    `⚡ *درجة الأهمية:* ${SEVERITY_LABELS[inc.severity]}`,
    `📍 *المنطقة:* ${inc.zone}`,
    `🕒 *التوقيت:* ${inc.dateKey} | ${inc.timeStr}`,
    `📍 *الحالة:* ${inc.status === 'open' ? 'مفتوح (قيد المتابعة)' : 'تمت المعالجة / مغلق'}`,
    `━━━━━━━━━━━━━━`,
    `📝 *التفاصيل:*`,
    inc.description,
  ];

  if (inc.actionTaken) {
    lines.push('', `✅ *الإجراء المتخذ:* ${inc.actionTaken}`);
  }

  lines.push('', `👤 *مسجل بواسطة:* ${inc.recordedByName}`);

  const photos = inc.photoUrls || [];
  if (photos.length > 0) {
    lines.push('', `📸 *الصور المرفقة (${photos.length}):*`);
    photos.forEach((url, idx) => {
      lines.push(`${idx + 1}. ${url}`);
    });
  }

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe contexts
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
