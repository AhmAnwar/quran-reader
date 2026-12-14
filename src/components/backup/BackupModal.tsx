import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Upload,
  X,
} from 'lucide-react';
import { getReciterById } from '../../data/reciters';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { useBookmarks } from '../../hooks/useBookmarks';
import { useSettings } from '../../hooks/useSettings';
import {
  downloadBackupJson,
  parseBackupFileText,
  persistBackupToStorage,
} from '../../services/backupService';
import type { QuranReaderBackup } from '../../types/backup';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BackupModal({ isOpen, onClose }: BackupModalProps) {
  const { settings, replaceSettings } = useSettings();
  const { bookmarks, readingProgress, replaceBookmarksState } = useBookmarks();
  const { updateRepeatSettings } = useAudioPlayer();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<QuranReaderBackup | null>(null);
  const [pendingFileName, setPendingFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPendingBackup(null);
    setPendingFileName('');
    setErrorMsg(null);
    setSuccessMsg(null);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeReciter = getReciterById(settings.reciterId);

  const handleExport = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      downloadBackupJson();
      setSuccessMsg('تم تصدير النسخة الاحتياطية وتنزيل ملف JSON بنجاح.');
    } catch {
      setErrorMsg('تعذر إنشاء ملف النسخة الاحتياطية.');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setPendingBackup(null);
    setPendingFileName(file.name);

    try {
      const text = await file.text();
      const validation = parseBackupFileText(text);
      if (!validation.ok) {
        setErrorMsg(validation.error);
        return;
      }
      setPendingBackup(validation.backup);
    } catch {
      setErrorMsg('تعذر قراءة الملف المحدد. تأكد أنه ملف JSON صالح.');
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingBackup) return;
    persistBackupToStorage(pendingBackup);
    replaceSettings(pendingBackup.data.settings);
    replaceBookmarksState(
      pendingBackup.data.bookmarks,
      pendingBackup.data.readingProgress,
    );
    updateRepeatSettings(pendingBackup.data.repeatSettings);

    setPendingBackup(null);
    setPendingFileName('');
    setErrorMsg(null);
    setSuccessMsg('تمت استعادة النسخة الاحتياطية وتطبيق جميع الإعدادات والبيانات بنجاح.');
  };

  const pendingReciter = pendingBackup
    ? getReciterById(pendingBackup.data.settings.reciterId)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div
        className="my-auto w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 id="backup-modal-title" className="text-base font-bold">
                النسخة الاحتياطية للبيانات (JSON)
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                تصدير واستيراد بياناتك المحلية بأمان دون خادم
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة النسخة الاحتياطية"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Current Local Summary */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-[var(--accent-primary)]">
              ملخص البيانات المحفوظة حاليًا في هذا المتصفح
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-2 border border-[var(--border-subtle)]/70">
                <span className="text-[var(--text-secondary)] block">الآيات المفضلة</span>
                <strong className="text-[var(--text-primary)]">
                  {toArabicDigits(bookmarks.length)} آية
                </strong>
              </div>
              <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-2 border border-[var(--border-subtle)]/70">
                <span className="text-[var(--text-secondary)] block">موضع التوقف</span>
                <strong className="text-[var(--text-primary)] truncate block">
                  {readingProgress
                    ? `${readingProgress.surahName} (${toArabicDigits(readingProgress.ayahNumber)})`
                    : 'غير محدد'}
                </strong>
              </div>
              <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-2 border border-[var(--border-subtle)]/70">
                <span className="text-[var(--text-secondary)] block">القارئ المختار</span>
                <strong className="text-[var(--text-primary)] truncate block">
                  {activeReciter.name}
                </strong>
              </div>
              <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-2 border border-[var(--border-subtle)]/70">
                <span className="text-[var(--text-secondary)] block">المظهر وحجم الخط</span>
                <strong className="text-[var(--text-primary)]">
                  {settings.theme === 'dark' ? 'ليلي' : 'نهاري'} •{' '}
                  {toArabicDigits(settings.fontSize)}
                </strong>
              </div>
            </div>
          </section>

          {/* Export Section */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold">تصدير نسخة احتياطية</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                تنزيل ملف JSON يضم المفضلة، آخر قراءة، القارئ، وإعدادات المظهر والخط والتكرار.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>تصدير JSON</span>
            </button>
          </section>

          {/* Import Section */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold">استيراد نسخة احتياطية</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  اختر ملف <code>.json</code> مصدّر مسبقًا للتحقق منه واستعادته.
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileChange(e)}
                aria-label="اختيار ملف النسخة الاحتياطية JSON"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs sm:text-sm font-semibold hover:border-[var(--accent-primary)]/45 transition-colors cursor-pointer shrink-0"
              >
                <Upload className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>اختيار ملف JSON</span>
              </button>
            </div>

            {pendingBackup && (
              <div className="rounded-xl border border-[var(--accent-gold)]/45 bg-[var(--bg-surface)] p-3.5 space-y-3">
                <div className="flex items-start gap-2">
                  <FileJson className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-gold)]" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-[var(--text-primary)]">
                      تم التحقق من سلامة الملف: {pendingFileName}
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      تاريخ النسخة: {pendingBackup.exportedAt.slice(0, 10)} • المفضلة:{' '}
                      {toArabicDigits(pendingBackup.data.bookmarks.length)} آية • القارئ:{' '}
                      {pendingReciter?.name} • المظهر:{' '}
                      {pendingBackup.data.settings.theme === 'dark' ? 'ليلي' : 'نهاري'}
                    </p>
                    <p className="text-amber-700 dark:text-amber-300 font-medium">
                      تنبيه: سيؤدي التأكيد إلى استبدال البيانات المحلية الحالية بمحتوى هذه النسخة.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingBackup(null);
                      setPendingFileName('');
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    className="rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
                  >
                    تأكيد الاستعادة
                  </button>
                </div>
              </div>
            )}
          </section>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl bg-emerald-500/12 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
