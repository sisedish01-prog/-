import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { AuthUser, LanguageCode, UserRole } from '../types';
import { UI_STRINGS } from '../i18n/uiStrings';

interface AuthModalProps {
  lang: LanguageCode;
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: AuthUser, csrfToken: string | null) => void;
}

type AuthMode = 'login' | 'register' | 'reset' | 'setup_admin';

export function AuthModal({ lang, open, onClose, onAuthenticated }: AuthModalProps) {
  const ui = UI_STRINGS[lang];
  const isAm = lang === 'am' || lang === 'ti';
  const [mode, setMode] = useState<AuthMode>('register');
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('0911');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('seller');
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [resetToken, setResetToken] = useState('');
  const [resetIssued, setResetIssued] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch('/api/v1/auth/status')
      .then((r) => r.json())
      .then((json: { success: boolean; data?: { adminSetupRequired?: boolean } }) => {
        setAdminSetupRequired(Boolean(json.success && json.data?.adminSetupRequired));
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'reset') {
        if (!resetToken) {
          const res = await fetch('/api/v1/auth/password-reset/request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
            body: JSON.stringify({ email }),
          });
          const json = (await res.json()) as {
            success: boolean;
            data?: { message: string; sandboxToken?: string };
            error?: { message: string };
          };
          if (!res.ok || !json.success) {
            setError(json.error?.message || ui.authFailed);
          } else {
            setInfo(json.data?.message || 'Reset link issued.');
            if (json.data?.sandboxToken) {
              setResetIssued(json.data.sandboxToken);
              setResetToken(json.data.sandboxToken);
            }
          }
        } else {
          const res = await fetch('/api/v1/auth/password-reset/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
            body: JSON.stringify({ token: resetToken, newPassword: password }),
          });
          const json = (await res.json()) as { success: boolean; error?: { message: string } };
          if (!res.ok || !json.success) {
            setError(json.error?.message || ui.authFailed);
          } else {
            setInfo(isAm ? 'የይለፍ ቃልዎ ተቀይሯል። አሁን ይግቡ።' : 'Password updated. Please sign in.');
            setResetToken('');
            setResetIssued('');
            setPassword('');
            setMode('login');
          }
        }
        return;
      }

      const endpoint =
        mode === 'login'
          ? '/api/v1/auth/login'
          : mode === 'setup_admin'
            ? '/api/v1/auth/setup-admin'
            : '/api/v1/auth/register';

      const body =
        mode === 'login'
          ? { email, password }
          : mode === 'setup_admin'
            ? { name, email, phone, password }
            : { name, email, phone, password, role, marketingConsent };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { user: AuthUser; csrfToken?: string | null };
        error?: { message: string };
      };
      if (!res.ok || !json.success || !json.data?.user) {
        setError(json.error?.message || ui.authFailed);
      } else {
        onAuthenticated(json.data.user, json.data.csrfToken ?? null);
        onClose();
      }
    } catch {
      setError(ui.authNetworkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? ui.authSignInTitle : ui.authCreateTitle}
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-mk-border p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-mk-border pb-3">
          <h2 className="text-lg font-bold text-mk-text">
            {mode === 'login'
              ? ui.authSignInTitle
              : mode === 'reset'
                ? isAm
                  ? 'የይለፍ ቃል ዳግም አስጀምር'
                  : 'Reset Password'
                : mode === 'setup_admin'
                  ? isAm
                    ? 'የመጀመሪያ አስተዳዳሪ ማዋቀር'
                    : 'First-Run Admin Setup'
                  : ui.authCreateTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.cancel}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-mk-muted hover:bg-mk-bg cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1 p-1 bg-mk-skeleton rounded-lg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => { setMode('register'); setError(''); setInfo(''); }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'register' ? 'bg-white text-mk-text' : 'text-mk-muted'
            }`}
          >
            {ui.authCreateTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => { setMode('login'); setError(''); setInfo(''); }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-mk-text' : 'text-mk-muted'
            }`}
          >
            {ui.authSignInTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'reset'}
            onClick={() => { setMode('reset'); setError(''); setInfo(''); }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'reset' ? 'bg-white text-mk-text' : 'text-mk-muted'
            }`}
          >
            {isAm ? 'ይለፍ ቃል?' : 'Reset'}
          </button>
        </div>

        {adminSetupRequired && mode !== 'setup_admin' && (
          <div className="rounded-lg border border-mk-primary/30 bg-mk-primary/5 p-3 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-mk-text">
              <ShieldCheck className="h-4 w-4 text-mk-primary shrink-0" aria-hidden="true" />
              <span>{isAm ? 'ገና አስተዳዳሪ አልተፈጠረም።' : 'No admin account configured yet.'}</span>
            </span>
            <button
              type="button"
              onClick={() => { setMode('setup_admin'); setError(''); setInfo(''); }}
              className="font-semibold text-mk-primary hover:underline whitespace-nowrap cursor-pointer"
            >
              {isAm ? 'አዋቅር' : 'Set up'}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {(mode === 'register' || mode === 'setup_admin') && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-mk-muted mb-1">{ui.authFullName}</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                  placeholder="Abebe Kebede"
                />
              </div>
              <div className={mode === 'setup_admin' ? '' : 'grid grid-cols-2 gap-3'}>
                <div>
                  <label htmlFor="auth-phone" className="block text-xs font-medium text-mk-muted mb-1">{ui.authPhone}</label>
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin"
                    placeholder="0911245678"
                  />
                </div>
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-role" className="block text-xs font-medium text-mk-muted mb-1">{ui.authRole}</label>
                    <select
                      id="auth-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-2 text-sm"
                    >
                      <option value="buyer">{ui.roleBuyer}</option>
                      <option value="seller">{ui.roleSeller}</option>
                      <option value="property_owner">{isAm ? 'የንብረት ባለቤት (አከራይ)' : 'Property Owner (Rental)'}</option>
                      <option value="service_provider">{ui.roleServiceProvider}</option>
                      <option value="employer">{ui.roleEmployer}</option>
                      <option value="bookseller">{isAm ? 'መፅሃፍ ሻጭ (የታተመ)' : 'Bookseller (Print)'}</option>
                      <option value="logistics_operator">{ui.roleLogistics}</option>
                      <option value="merchant">{ui.roleMerchant}</option>
                      <option value="enterprise">{ui.roleEnterprise}</option>
                    </select>
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-mk-muted mb-1">{ui.authEmail}</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin"
              placeholder="name@example.com"
            />
          </div>

          {mode === 'reset' && (
            <div>
              <label htmlFor="auth-reset-token" className="block text-xs font-medium text-mk-muted mb-1">
                {isAm ? 'የዳግም ማስጀመሪያ ኮድ (ካለ)' : 'Reset Token (after requesting)'}
              </label>
              <input
                id="auth-reset-token"
                type="text"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-mono"
                placeholder={isAm ? 'መጀመሪያ ኮድ ይጠይቁ' : 'Request token first'}
              />
              {resetIssued && (
                <p className="text-[11px] text-mk-secondary mt-1 break-all">
                  {isAm ? 'ሳንድቦክስ ኮድ: ' : 'Sandbox token: '}
                  {resetIssued}
                </p>
              )}
            </div>
          )}

          {(mode !== 'reset' || Boolean(resetToken)) && (
            <div>
              <label htmlFor="auth-pass" className="block text-xs font-medium text-mk-muted mb-1">
                {mode === 'reset'
                  ? isAm
                    ? 'አዲስ የይለፍ ቃል'
                    : 'New Password'
                  : ui.authPassword}
              </label>
              <input
                id="auth-pass"
                type="password"
                required
                minLength={mode === 'setup_admin' ? 10 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin"
                placeholder={mode === 'setup_admin' ? (isAm ? 'ቢያንስ 10 ፊደላት/ቁጥሮች' : 'Min 10 characters') : ui.authPasswordPlaceholder}
              />
            </div>
          )}

          {mode === 'register' && (
            <label className="flex items-start gap-2 text-xs text-mk-muted cursor-pointer">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="mt-0.5 accent-mk-primary"
              />
              <span>{ui.authMarketingLabel}</span>
            </label>
          )}

          {mode === 'setup_admin' && (
            <p className="text-[11px] text-mk-muted bg-mk-bg rounded-lg px-3 py-2">
              {isAm
                ? 'ይህ አንድ ጊዜ ብቻ የሚሠራ ማዋቀሪያ ነው። ዋና አስተዳዳሪ ከተፈጠረ በኋላ ለዘላለም ይቆለፋል።'
                : 'One-time setup. Once the first Super Admin is created, this form is permanently locked.'}
            </p>
          )}

          {error && <p className="text-xs text-mk-warn-text bg-mk-warn-bg rounded-lg px-3 py-2">{error}</p>}
          {info && <p className="text-xs text-mk-secondary bg-mk-primary-soft rounded-lg px-3 py-2">{info}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[42px] rounded-lg bg-mk-primary text-white text-sm font-semibold hover:bg-mk-primary-hover cursor-pointer disabled:opacity-60"
          >
            {loading
              ? ui.authPleaseWait
              : mode === 'login'
                ? ui.authSignInTab
                : mode === 'setup_admin'
                  ? isAm
                    ? 'ዋና አስተዳዳሪ ፍጠር'
                    : 'Create Super Admin'
                  : mode === 'reset'
                    ? resetToken
                      ? isAm
                        ? 'የይለፍ ቃል ቀይር'
                        : 'Update Password'
                      : isAm
                        ? 'ኮድ ላክ'
                        : 'Request Reset Token'
                    : ui.authCreateTab}
          </button>
          <p className="text-[11px] text-mk-muted text-center">{ui.authScryptNote}</p>
        </form>
      </div>
    </div>
  );
}
