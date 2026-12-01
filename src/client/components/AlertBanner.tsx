import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type AlertVariant = 'success' | 'error' | 'warning' | 'info';

interface AlertBannerProps {
  variant: AlertVariant;
  title?: string;
  message: string;
  onClose?: () => void;
}

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

/**
 * Mensagem visual clara de sucesso, alerta ou erro para orientar o operador (RNF03).
 */
export function AlertBanner({ variant, title, message, onClose }: AlertBannerProps) {
  const Icon = ICONS[variant];

  return (
    <div className={`alert alert-${variant}`} role="alert">
      <div className="alert-content">
        <Icon size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div>
          {title && <div className="alert-title">{title}</div>}
          <div>{message}</div>
        </div>
      </div>

      {onClose && (
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Fechar mensagem"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}
