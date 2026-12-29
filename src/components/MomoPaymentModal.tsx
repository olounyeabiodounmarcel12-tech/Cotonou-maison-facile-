import { useState } from 'react';
import { CheckCircle2, Lock, Smartphone, X } from 'lucide-react';
import { PaymentMethod, formatFcfa } from '../types';

interface MomoPaymentModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  amountFcfa: number;
  confirmLabel: string;
  defaultPhone?: string;
  onClose: () => void;
  onConfirm: (method: PaymentMethod, payerPhone: string, reference: string) => void;
}

export function MomoPaymentModal({
  open,
  title,
  subtitle,
  amountFcfa,
  confirmLabel,
  defaultPhone = '',
  onClose,
  onConfirm,
}: MomoPaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('MTN MoMo');
  const [phone, setPhone] = useState(defaultPhone || '01 97 ');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8) {
      setError('Entrez un numéro Bénin valide (ex: 01 97 00 00 00).');
      return;
    }
    setError('');
    setProcessing(true);
    const reference = `CMF-${Date.now().toString().slice(-6)}`;
    window.setTimeout(() => {
      setProcessing(false);
      onConfirm(method, phone.trim(), reference);
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="momo-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E6E8EC] sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="momo-modal-title" className="font-display text-lg font-bold text-[#14181F]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#5A6270]">{subtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F6F7F8] text-[#5A6270] transition-colors hover:bg-[#E6E8EC] hover:text-[#14181F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F6F7F8] px-4 py-3">
          <span className="text-sm font-medium text-[#5A6270]">Montant à payer</span>
          <span className="font-display text-xl font-extrabold text-[#14181F] tabular-nums">
            {formatFcfa(amountFcfa)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="block text-sm font-semibold text-[#14181F]">
              Choisir le mode de paiement
            </span>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod('MTN MoMo')}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border-2 px-3 py-2 text-center transition-colors ${
                  method === 'MTN MoMo'
                    ? 'border-[#FFCC00] bg-[#FFFBEB] text-[#14181F]'
                    : 'border-[#E6E8EC] bg-white text-[#5A6270] hover:border-[#D0D4DC]'
                }`}
              >
                <span className="text-sm font-bold text-[#14181F]">MTN MoMo</span>
                <span className="text-xs text-[#5A6270]">*880#</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('Moov Money')}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border-2 px-3 py-2 text-center transition-colors ${
                  method === 'Moov Money'
                    ? 'border-[#00A651] bg-[#ECFDF5] text-[#14181F]'
                    : 'border-[#E6E8EC] bg-white text-[#5A6270] hover:border-[#D0D4DC]'
                }`}
              >
                <span className="text-sm font-bold text-[#14181F]">Moov Money</span>
                <span className="text-xs text-[#5A6270]">*855#</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="momo-phone" className="block text-sm font-semibold text-[#14181F]">
              Numéro {method}
            </label>
            <div className="relative mt-1.5">
              <Smartphone
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6270]"
                aria-hidden="true"
              />
              <input
                id="momo-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+229 01 97 00 00 00"
                className="min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white pl-10 pr-4 text-sm font-medium text-[#14181F] outline-none transition-colors focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
              />
            </div>
            {error && <p className="mt-1.5 text-xs font-medium text-[#C62828]">{error}</p>}
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-[#5A6270]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00A651]" aria-hidden="true" />
            <span>
              Mode démonstration : la confirmation valide immédiatement le paiement {method} sans débit réel sur votre compte.
            </span>
          </p>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] flex-1 rounded-xl border border-[#E6E8EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#14181F] transition-colors hover:bg-[#F6F7F8]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={processing}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#008A43] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {processing ? 'Validation...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
