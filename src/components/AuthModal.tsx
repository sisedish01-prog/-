import { useState } from 'react';
import { X } from 'lucide-react';
import type { AuthUser, LanguageCode, UserRole } from '../types';
import { UI_STRINGS } from '../i18n/uiStrings';

interface AuthModalProps {
  lang: LanguageCode;
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({ lang, open, onClose, onAuthenticated }: AuthModalProps) {
  const ui = UI_STRINGS[lang];
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('0911');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('seller');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, phone, password, role, marketingConsent };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { success: boolean; data?: { user: AuthUser }; error?: { message: string } };
      if (!res.ok || !json.success || !json.data?.user) {
        setError(json.error?.message || ui.authFailed);
      } else {
        onAuthenticated(json.data.user);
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
      <div className="w-full max-w-md bg-white rounded-2xl border border-mk-border p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-mk-border pb-3">
          <h2 className="text-lg font-bold text-mk-text">
            {mode === 'login' ? ui.authSignInTitle : ui.authCreateTitle}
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
            onClick={() => { setMode('register'); setError(''); }}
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
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-mk-text' : 'text-mk-muted'
            }`}
          >
            {ui.authSignInTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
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
              <div className="grid grid-cols-2 gap-3">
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
                    <option value="service_provider">{ui.roleServiceProvider}</option>
                    <option value="employer">{ui.roleEmployer}</option>
                    <option value="logistics_operator">{ui.roleLogistics}</option>
                    <option value="merchant">{ui.roleMerchant}</option>
                    <option value="enterprise">{ui.roleEnterprise}</option>
                  </select>
                </div>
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

          <div>
            <label htmlFor="auth-pass" className="block text-xs font-medium text-mk-muted mb-1">{ui.authPassword}</label>
            <input
              id="auth-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin"
              placeholder={ui.authPasswordPlaceholder}
            />
          </div>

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

          {error && <p className="text-xs text-mk-warn-text bg-mk-warn-bg rounded-lg px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[42px] rounded-lg bg-mk-primary text-white text-sm font-semibold hover:bg-mk-primary-hover cursor-pointer disabled:opacity-60"
          >
            {loading ? ui.authPleaseWait : mode === 'login' ? ui.authSignInTab : ui.authCreateTab}
          </button>
          <p className="text-[11px] text-mk-muted text-center">
            {ui.authScryptNote}
          </p>
        </form>
      </div>
    </div>
  );
}
