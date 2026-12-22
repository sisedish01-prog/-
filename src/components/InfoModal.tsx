import { X } from 'lucide-react';
import type { LanguageCode } from '../types';
import { UI_STRINGS } from '../i18n/uiStrings';

interface InfoModalProps {
  lang: LanguageCode;
  mode: 'docs' | 'policies' | null;
  onClose: () => void;
}

export function InfoModal({ lang, mode, onClose }: InfoModalProps) {
  if (!mode) return null;
  const ui = UI_STRINGS[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'docs' ? ui.docsModalTitle : ui.policiesModalTitle}
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white rounded-2xl border border-mk-border p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-mk-border pb-3">
          <h2 className="text-lg font-bold text-mk-text">
            {mode === 'docs' ? ui.docsModalTitle : ui.policiesModalTitle}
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

        {mode === 'docs' ? (
          <div className="space-y-4 text-sm text-mk-body">
            <p>{ui.docsIntro}</p>
            <div className="space-y-1 font-mono text-[11px] bg-mk-bg p-4 rounded-xl border border-mk-border">
              <p>POST /api/v1/auth/register | /login | /logout | GET /me</p>
              <p>POST /api/v1/auth/otp/request | /verify (LogSmsDriver)</p>
              <p>GET  /api/v1/listings?q=&type=&subcategory=&location=&minPrice=&maxPrice=&condition=&verified=</p>
              <p>POST /api/v1/listings | PUT /:id | DELETE /:id | POST /:id/renew</p>
              <p>PATCH /api/v1/listings/:id/status | POST /:id/view</p>
              <p>POST /api/v1/jobs/:id/apply | PATCH /api/v1/jobs/applications/:id</p>
              <p>POST /api/v1/messages | /reviews | /reviews/:id/reply | /reports</p>
              <p>POST /api/v1/payment-proofs (SHA-256 + unique ref detection)</p>
              <p>PATCH /api/v1/admin/payment-proofs/:id | /verifications/:id | /reports/:id | /tickets/:id</p>
              <p>POST /api/v1/admin/locations | GET /api/v1/admin/backup</p>
              <p>POST /api/v1/enterprise/branches | /inventory | /inventory/:id/adjust</p>
              <p>GET  /sitemap.xml | /robots.txt</p>
            </div>
            <p className="text-xs text-mk-muted leading-relaxed">{ui.docsDeliverables}</p>
            <div className="flex flex-wrap gap-3 text-xs">
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="text-mk-primary underline">{ui.viewSitemap}</a>
              <a href="/robots.txt" target="_blank" rel="noreferrer" className="text-mk-primary underline">{ui.viewRobots}</a>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-mk-body leading-relaxed">
            <section>
              <h3 className="font-semibold text-mk-text">{ui.policyTradeTitle}</h3>
              <p className="mt-1 text-xs text-mk-muted">{ui.policyTradeBody}</p>
            </section>
            <section>
              <h3 className="font-semibold text-mk-text">{ui.policyProhibitedTitle}</h3>
              <p className="mt-1 text-xs text-mk-muted">{ui.policyProhibitedBody}</p>
            </section>
            <section>
              <h3 className="font-semibold text-mk-text">{ui.policyPrivacyTitle}</h3>
              <p className="mt-1 text-xs text-mk-muted">{ui.policyPrivacyBody}</p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
