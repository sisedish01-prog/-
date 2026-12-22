import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  Download,
  RefreshCw,
  Rocket,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  AppSnapshot,
  AuthUser,
  LanguageCode,
  ListingItem,
  ListingType,
  NotificationPreferences,
  OfflineDraft,
  UserRole,
} from '../types';
import {
  UI_STRINGS,
  localizeListingType,
  localizePlanName,
  localizeRole,
  localizeStatus,
} from '../i18n/uiStrings';
import { BUSINESS_STRINGS } from '../i18n/businessStrings';
import { csvEscape, formatEtb, maskIdentifierForExport } from '../utils/format';

interface DashboardHubProps {
  lang: LanguageCode;
  syncNowLabel: string;
  snapshot: AppSnapshot;
  currentUser: AuthUser | null;
  offlineDrafts: OfflineDraft[];
  isOffline: boolean;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onOpenAuth: () => void;
  onLogout: () => Promise<void>;
  onOpenListing: (listing: ListingItem) => void;
  onEditListing: (listing: ListingItem) => void;
  onDeleteListing: (id: string) => Promise<void>;
  onRenewListing: (id: string) => Promise<void>;
  onBoostListing: (id: string, days: 0 | 7 | 14 | 30) => Promise<void>;
  onUpdateListingStatus: (id: string, status: ListingItem['status']) => Promise<void>;
  onSyncDrafts: () => Promise<void>;
  onEditDraft: (draft: OfflineDraft) => void;
  onDeleteDraft: (clientUuid: string) => Promise<void>;
  onReviewProof: (id: string, status: 'approved' | 'rejected', reason: string) => Promise<void>;
  onRefundProof?: (id: string, reason: string) => Promise<void>;
  onReviewVerification: (id: string, status: 'approved' | 'rejected', reason: string) => Promise<void>;
  onReviewReport: (id: string, status: 'dismissed' | 'actioned', note: string) => Promise<void>;
  onReplyTicket: (id: string, reply: string, status: 'answered' | 'resolved') => Promise<void>;
  onAddLocation: (payload: { region: string; city: string; subCity: string; labelAm: string }) => Promise<void>;
  onAddBranch: (payload: { name: string; location: string; manager: string }) => Promise<void>;
  onAddSku: (payload: { sku: string; name: string; variant: string; branchId: string; quantity: number; lowStockThreshold: number; unitPriceEtb: number }) => Promise<void>;
  onAdjustStock: (inventoryId: string, delta: number, reason: string) => Promise<void>;
  onUpdateJobApp: (id: string, status: 'shortlisted' | 'rejected') => Promise<void>;
  onMarkNotificationsRead: () => Promise<void>;
  onUpdateNotifPrefs: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  onSubmitTicket: (subject: string, category: string, message: string) => Promise<void>;
  onRequestOtp: (phone: string) => Promise<{ ok: boolean; code?: string; error?: string }>;
  onVerifyOtp: (phone: string, code: string) => Promise<{ ok: boolean; error?: string }>;
}

export function DashboardHub({
  lang,
  syncNowLabel,
  snapshot,
  currentUser,
  offlineDrafts,
  isOffline,
  activeRole,
  onChangeRole,
  onOpenAuth,
  onLogout,
  onOpenListing,
  onEditListing,
  onDeleteListing,
  onRenewListing,
  onBoostListing,
  onUpdateListingStatus,
  onSyncDrafts,
  onEditDraft,
  onDeleteDraft,
  onReviewProof,
  onRefundProof,
  onReviewVerification,
  onReviewReport,
  onReplyTicket,
  onAddLocation,
  onAddBranch,
  onAddSku,
  onAdjustStock,
  onUpdateJobApp,
  onMarkNotificationsRead,
  onUpdateNotifPrefs,
  onSubmitTicket,
  onRequestOtp,
  onVerifyOtp,
}: DashboardHubProps) {
  const ui = UI_STRINGS[lang];
  const bs = BUSINESS_STRINGS[lang];
  const [boostMenuId, setBoostMenuId] = useState<string | null>(null);
  const [adminReason, setAdminReason] = useState<Record<string, string>>({});
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketBody, setTicketBody] = useState('');
  const [ticketDone, setTicketDone] = useState(false);

  const [newRegion, setNewRegion] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newSubCity, setNewSubCity] = useState('');
  const [newLabelAm, setNewLabelAm] = useState('');

  const [branchFilter, setBranchFilter] = useState('all');
  const [branchName, setBranchName] = useState('');
  const [branchLoc, setBranchLoc] = useState('');
  const [branchMgr, setBranchMgr] = useState('');
  const [skuCode, setSkuCode] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuVariant, setSkuVariant] = useState('');
  const [skuQty, setSkuQty] = useState('10');
  const [skuPrice, setSkuPrice] = useState('12000');

  const [otpPhone, setOtpPhone] = useState('0911245678');
  const [otpCode, setOtpCode] = useState('');
  const [otpStatus, setOtpStatus] = useState('');

  const isEnterprise = activeRole === 'enterprise' || activeRole === 'merchant';
  const isAdmin = activeRole === 'admin' || activeRole === 'super_admin' || activeRole === 'moderator';
  const hasRealStaffAccess =
    currentUser?.role === 'super_admin' || currentUser?.role === 'admin' || currentUser?.role === 'moderator';

  const totalViews = snapshot.listings.reduce((s, l) => s + l.views, 0);
  const totalLeads = snapshot.listings.reduce((s, l) => s + l.leadsCount, 0);
  const unreadNotifs = snapshot.notifications.filter((n) => !n.read).length;
  const lowStockItems = snapshot.inventory.filter((i) => i.quantity <= i.lowStockThreshold);
  const filteredInventory =
    branchFilter === 'all' ? snapshot.inventory : snapshot.inventory.filter((i) => i.branchId === branchFilter);

  const byType = (['sales', 'rentals', 'services', 'jobs', 'logistics', 'books'] as ListingType[]).map((type) => ({
    type,
    label: localizeListingType(type, lang),
    count: snapshot.listings.filter((l) => l.listingType === type).length,
    leads: snapshot.listings.filter((l) => l.listingType === type).reduce((a, b) => a + b.leadsCount, 0),
  }));
  const maxTypeCount = Math.max(1, ...byType.map((t) => t.count));

  const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n);

  function exportMaskedCsv() {
    const headers = ['ListingCode', 'Type', 'Location', 'PriceETB', 'Views', 'Leads', 'SellerPhoneMasked', 'Status'];
    const rows = snapshot.listings.map((l) => [
      csvEscape(l.listingCode),
      csvEscape(l.listingType),
      csvEscape(l.locationLabel),
      csvEscape(l.priceEtb),
      csvEscape(l.views),
      csvEscape(l.leadsCount),
      csvEscape(maskIdentifierForExport(l.seller.phone)),
      csvEscape(l.status),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'maraki-gebeya-analytics-masked.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleTicketSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketBody.trim().length < 8) return;
    await onSubmitTicket(ticketSubject.trim(), 'trust', ticketBody.trim());
    setTicketSubject('');
    setTicketBody('');
    setTicketDone(true);
    setTimeout(() => setTicketDone(false), 3000);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-mk-text">{ui.dashTitle}</h1>
          <p className="text-sm text-mk-muted">{ui.dashSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {currentUser ? (
            <div className="flex items-center gap-2 text-xs bg-white border border-mk-border rounded-lg px-3 py-1.5">
              <UserCheck className="h-3.5 w-3.5 text-mk-primary" />
              <span className="font-medium text-mk-text">{currentUser.name}</span>
              <span className="text-mk-muted">· {localizeRole(currentUser.role, ui)}</span>
              <button type="button" onClick={onLogout} className="ml-2 text-mk-warn-text underline cursor-pointer">
                {ui.signOut}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-3.5 py-1.5 rounded-lg border border-mk-primary text-mk-primary text-xs font-semibold hover:bg-mk-primary/5 cursor-pointer"
            >
              {ui.signInCreateBtn}
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-mk-skeleton rounded-lg" role="tablist" aria-label={ui.authRole}>
            {([
              { id: 'seller', label: ui.roleSeller },
              { id: 'enterprise', label: ui.roleEnterprise },
              { id: 'admin', label: ui.roleAdmin },
            ] as { id: UserRole; label: string }[]).map((r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={activeRole === r.id || (r.id === 'seller' && !isEnterprise && !isAdmin)}
                onClick={() => onChangeRole(r.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeRole === r.id || (r.id === 'seller' && !isEnterprise && !isAdmin)
                    ? 'bg-white text-mk-text shadow-xs'
                    : 'text-mk-muted hover:text-mk-text'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-mk-border p-4">
          <p className="text-xs text-mk-muted">{ui.kpiActiveListings}</p>
          <p className="mt-1 text-2xl font-bold text-mk-text font-latin tabular-nums">
            {fmtNum(snapshot.listings.filter((l) => l.status === 'active').length)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-mk-border p-4">
          <p className="text-xs text-mk-muted">{ui.kpiTotalViews}</p>
          <p className="mt-1 text-2xl font-bold text-mk-text font-latin tabular-nums">{fmtNum(totalViews)}</p>
        </div>
        <div className="bg-white rounded-xl border border-mk-border p-4">
          <p className="text-xs text-mk-muted">{ui.kpiContactLeads}</p>
          <p className="mt-1 text-2xl font-bold text-mk-primary font-latin tabular-nums">{fmtNum(totalLeads)}</p>
        </div>
        <div className="bg-white rounded-xl border border-mk-border p-4">
          <p className="text-xs text-mk-muted">{ui.kpiPendingReviews}</p>
          <p className="mt-1 text-2xl font-bold text-[#B45309] font-latin tabular-nums">
            {fmtNum(
              snapshot.paymentProofs.filter((p) => p.status === 'pending').length +
                snapshot.verifications.filter((v) => v.status === 'pending').length +
                snapshot.reports.filter((r) => r.status === 'open').length
            )}
          </p>
        </div>
      </div>

      {offlineDrafts.length > 0 && (
        <section className="bg-mk-warn-bg/60 rounded-xl border border-mk-accent/40 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-mk-warn-text">{ui.offlineDraftsPanelTitle}</h2>
              <p className="text-xs text-mk-warn-text/80">{ui.offlineDraftsPanelNote}</p>
            </div>
            <button
              type="button"
              disabled={isOffline}
              onClick={onSyncDrafts}
              className="px-3.5 py-2 rounded-lg bg-mk-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{syncNowLabel}</span>
            </button>
          </div>
          <div className="divide-y divide-mk-accent/20">
            {offlineDrafts.map((d) => (
              <div key={d.clientUuid} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-mk-text">{d.title}</p>
                  <p className="text-xs text-mk-warn-text font-latin tabular-nums">
                    {formatEtb(d.priceEtb, lang)} · {localizeListingType(d.listingType, lang)} · {d.clientUuid.slice(0, 8)} · {d.syncState}
                  </p>
                  {d.syncError && <p className="text-xs text-mk-warn-text font-medium">{d.syncError}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => onEditDraft(d)} className="px-3 py-1.5 rounded-lg border border-mk-warn-text/40 text-xs font-medium text-mk-warn-text cursor-pointer">
                    {ui.edit}
                  </button>
                  <button type="button" onClick={() => onDeleteDraft(d.clientUuid)} aria-label={`${ui.delete}: ${d.title}`} className="p-1.5 rounded-lg text-mk-warn-text hover:bg-mk-warn-text/10 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-xl border border-mk-border p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-mk-text flex items-center gap-2">
              <Bell className="h-4 w-4 text-mk-primary" aria-hidden="true" />
              <span>{ui.notificationsTitle} ({unreadNotifs} {ui.unreadLabel})</span>
            </h2>
            {unreadNotifs > 0 && (
              <button type="button" onClick={onMarkNotificationsRead} className="text-xs font-medium text-mk-primary hover:underline cursor-pointer">
                {ui.markAllRead}
              </button>
            )}
          </div>
          <div className="divide-y divide-mk-divider max-h-56 overflow-y-auto">
            {snapshot.notifications.slice(0, 8).map((n) => (
              <div key={n.id} className={`py-2.5 text-xs space-y-0.5 ${n.read ? 'opacity-65' : ''}`}>
                <p className="font-semibold text-mk-text">{n.title}</p>
                <p className="text-mk-muted">{n.body}</p>
                <p className="text-[11px] text-mk-muted font-latin">{n.createdAt.slice(0, 16).replace('T', ' ')}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-mk-border p-6 space-y-3">
          <h2 className="text-base font-semibold text-mk-text">{ui.notifConsentTitle}</h2>
          <div className="space-y-2.5 text-xs text-mk-body">
            {([
              { key: 'inApp', label: ui.prefInApp },
              { key: 'email', label: ui.prefEmail },
              { key: 'sms', label: ui.prefSms },
              { key: 'marketingConsent', label: ui.prefMarketing },
            ] as { key: keyof NotificationPreferences; label: string }[]).map((opt) => (
              <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={snapshot.notificationPrefs[opt.key]}
                  onChange={(e) => onUpdateNotifPrefs({ [opt.key]: e.target.checked })}
                  className="accent-mk-primary h-4 w-4"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {isAdmin && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-mk-text flex items-center gap-2">
                <Shield className="h-5 w-5 text-mk-primary" aria-hidden="true" />
                <span>{ui.adminProofQueueTitle}</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportMaskedCsv}
                  className="px-3.5 py-2 rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.exportMaskedCsv}</span>
                </button>
                <a
                  href="/api/v1/admin/backup"
                  className="px-3.5 py-2 rounded-lg border border-mk-primary text-xs font-medium text-mk-primary hover:bg-mk-primary/5 inline-flex items-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.jsonBackup}</span>
                </a>
              </div>
            </div>

            {!hasRealStaffAccess && (
              <div className="rounded-lg bg-mk-warn-bg text-mk-warn-text px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  {lang === 'am' || lang === 'ti'
                    ? 'የአስተዳዳሪ እርምጃዎች (ማጽደቅ፣ Backup፣ ሪፖርት) በሰርቨር ላይ የተቆለፉ ናቸው። በአስተዳዳሪ መለያ ይግቡ።'
                    : 'Administrator actions (payment approvals, backups, moderation) are enforced server-side. Sign in with an authorized staff account.'}
                </span>
                <button type="button" onClick={onOpenAuth} className="underline font-semibold cursor-pointer">
                  {ui.signInCreateBtn}
                </button>
              </div>
            )}

            <div className="divide-y divide-mk-border">
              {snapshot.paymentProofs.map((proof) => (
                <div key={proof.id} className="py-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-mk-text font-latin">
                        {proof.userName} · {localizePlanName(proof.planName, ui)} · {formatEtb(proof.amountEtb, lang)}
                      </p>
                      <p className="text-xs text-mk-muted font-latin">
                        {proof.paymentMethod.toUpperCase()} · <strong>{proof.transactionReference}</strong> · SHA-256: {proof.receiptHashSha256.slice(0, 14)}…
                      </p>
                      {proof.receiptAttached && (
                        <a
                          href={`/api/v1/admin/payment-proofs/${encodeURIComponent(proof.id)}/screenshot`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-mk-primary hover:underline"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          <span>{lang === 'am' || lang === 'ti' ? 'የደረሰኝ ምስል (ለአስተዳዳሪ ብቻ)' : 'View Private Receipt Screenshot'}</span>
                        </a>
                      )}
                      {(proof.duplicateRefFlag || proof.duplicateHashFlag) && (
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-mk-warn-text bg-mk-warn-bg px-2.5 py-1 rounded">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{ui.duplicateDetectedFull}</span>
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-mk-text">{ui.statusPrefix} {localizeStatus(proof.status, ui)}</span>
                  </div>

                  {proof.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminReason[proof.id] ?? ''}
                        onChange={(e) => setAdminReason((prev) => ({ ...prev, [proof.id]: e.target.value }))}
                        placeholder={ui.mandatoryReasonPlaceholder}
                        className="flex-1 min-w-[220px] rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs"
                      />
                      <button type="button" onClick={() => onReviewProof(proof.id, 'approved', adminReason[proof.id] || ui.defaultApproveReason)} className="px-3.5 py-1.5 rounded-lg bg-mk-secondary hover:bg-mk-secondary-hover text-white text-xs font-semibold cursor-pointer">
                        {ui.approveBtn}
                      </button>
                      <button type="button" onClick={() => onReviewProof(proof.id, 'rejected', adminReason[proof.id] || ui.defaultRejectReason)} className="px-3.5 py-1.5 rounded-lg border border-mk-warn-text text-mk-warn-text text-xs font-semibold cursor-pointer">
                        {ui.rejectBtn}
                      </button>
                    </div>
                  )}

                  {proof.status === 'approved' && onRefundProof && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminReason[`ref-${proof.id}`] ?? ''}
                        onChange={(e) => setAdminReason((prev) => ({ ...prev, [`ref-${proof.id}`]: e.target.value }))}
                        placeholder={lang === 'am' || lang === 'ti' ? 'የተመላሽ ምክንያት...' : 'Refund reason (min 4 chars)...'}
                        className="flex-1 min-w-[200px] rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onRefundProof(proof.id, adminReason[`ref-${proof.id}`] || 'Refunded by administrator')}
                        className="px-3 py-1.5 rounded-lg border border-mk-warn-text text-mk-warn-text text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'am' || lang === 'ti' ? 'ተመላሽ አድርግ' : 'Mark Refunded'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
              <h2 className="text-base font-semibold text-mk-text">{ui.categoryTrendsTitle}</h2>
              <div className="space-y-3">
                {byType.map((row) => (
                  <div key={row.type} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-mk-text">{row.label}</span>
                      <span className="text-mk-muted font-latin tabular-nums">{row.count} {ui.listingsWord} · {row.leads} {ui.leadsWord}</span>
                    </div>
                    <div className="h-2 rounded-full bg-mk-skeleton overflow-hidden">
                      <div className="h-full bg-mk-primary rounded-full" style={{ width: `${(row.count / maxTypeCount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
              <h2 className="text-base font-semibold text-mk-text">{ui.reportsQueueTitle}</h2>
              <div className="divide-y divide-mk-divider">
                {snapshot.reports.map((rpt) => (
                  <div key={rpt.id} className="py-3 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-mk-text">{rpt.listingTitle}</span>
                      <span className="text-mk-muted">{localizeStatus(rpt.status, ui)}</span>
                    </div>
                    <p className="text-mk-muted">{rpt.reason} — {rpt.details}</p>
                    {rpt.status === 'open' && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => onReviewReport(rpt.id, 'actioned', 'Flagged for manual audit')} className="px-3 py-1 rounded bg-mk-warn-text text-white font-medium cursor-pointer">
                          {ui.flagListingBtn}
                        </button>
                        <button type="button" onClick={() => onReviewReport(rpt.id, 'dismissed', 'No policy violation found')} className="px-3 py-1 rounded border border-mk-border-strong text-mk-body font-medium cursor-pointer">
                          {ui.dismissBtn}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
              <h2 className="text-base font-semibold text-mk-text">{ui.verificationsQueueTitle}</h2>
              <div className="divide-y divide-mk-divider">
                {snapshot.verifications.map((ver) => (
                  <div key={ver.id} className="py-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="font-semibold text-mk-text">{ver.userName}</span>
                      <span className="text-mk-muted">{localizeStatus(ver.status, ui)}</span>
                    </div>
                    <p className="text-mk-muted">{ver.requestedTier} · {ver.documentLabel}</p>
                    {ver.status === 'pending' && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => onReviewVerification(ver.id, 'approved', 'Documents verified')} className="px-3 py-1 rounded bg-mk-secondary hover:bg-mk-secondary-hover text-white font-medium cursor-pointer">
                          {ui.approveBtn}
                        </button>
                        <button type="button" onClick={() => onReviewVerification(ver.id, 'rejected', 'Unclear document scan')} className="px-3 py-1 rounded border border-mk-warn-text text-mk-warn-text font-medium cursor-pointer">
                          {ui.rejectBtn}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
              <h2 className="text-base font-semibold text-mk-text">{ui.supportQueueTitle}</h2>
              <div className="divide-y divide-mk-divider max-h-72 overflow-y-auto">
                {snapshot.tickets.map((tkt) => (
                  <div key={tkt.id} className="py-3 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-mk-text">{tkt.subject}</span>
                      <span className="text-mk-muted">{localizeStatus(tkt.status, ui)}</span>
                    </div>
                    <p className="text-mk-muted">{tkt.message}</p>
                    {tkt.reply && <p className="text-mk-primary">{ui.sellerReplyLabel} {tkt.reply}</p>}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={ticketReplies[tkt.id] ?? ''}
                        onChange={(e) => setTicketReplies((prev) => ({ ...prev, [tkt.id]: e.target.value }))}
                        placeholder={ui.writeReplyPlaceholder}
                        className="flex-1 rounded border border-mk-border-strong px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onReplyTicket(tkt.id, ticketReplies[tkt.id] || ui.statusResolved, 'resolved');
                          setTicketReplies((prev) => ({ ...prev, [tkt.id]: '' }));
                        }}
                        className="px-2.5 py-1 rounded bg-mk-primary text-white font-medium cursor-pointer"
                      >
                        {ui.resolveBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newRegion || !newCity || !newSubCity) return;
                await onAddLocation({ region: newRegion, city: newCity, subCity: newSubCity, labelAm: newLabelAm });
                setNewRegion('');
                setNewCity('');
                setNewSubCity('');
                setNewLabelAm('');
              }}
              className="bg-white rounded-xl border border-mk-border p-6 space-y-3"
            >
              <h2 className="text-base font-semibold text-mk-text">{ui.addLocationTitle}</h2>
              <p className="text-xs text-mk-muted">{ui.managingLocationsNote} {snapshot.locations.length}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <input type="text" required value={newRegion} onChange={(e) => setNewRegion(e.target.value)} placeholder={ui.regionPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                <input type="text" required value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder={ui.cityPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                <input type="text" required value={newSubCity} onChange={(e) => setNewSubCity(e.target.value)} placeholder={ui.subCityPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                <input type="text" value={newLabelAm} onChange={(e) => setNewLabelAm(e.target.value)} placeholder={ui.amharicLabelPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
              </div>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-mk-primary text-white text-xs font-semibold cursor-pointer">
                {ui.addLocationBtn}
              </button>
            </form>

            <div className="bg-white rounded-xl border border-mk-border p-6 space-y-3">
              <h2 className="text-base font-semibold text-mk-text">{ui.auditLogTitle}</h2>
              <div className="divide-y divide-mk-divider max-h-60 overflow-y-auto">
                {snapshot.auditLogs.slice(0, 15).map((log) => (
                  <div key={log.id} className="py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-mk-text">{log.action} · {log.actor}</p>
                    <p className="text-mk-muted">{log.detail}</p>
                    <p className="text-[11px] text-mk-muted font-latin">{log.createdAt.slice(0, 16).replace('T', ' ')}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {isEnterprise && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-mk-border p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-mk-text flex items-center gap-2">
                <Building2 className="h-5 w-5 text-mk-primary" aria-hidden="true" />
                <span>{ui.enterpriseBranchesTitle}</span>
              </h2>
              <select
                aria-label={ui.allBranches}
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 text-xs"
              >
                <option value="all">{ui.allBranches}</option>
                {snapshot.branches.map((br) => (
                  <option key={br.id} value={br.id}>{br.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {snapshot.branches.map((br) => (
                <div key={br.id} className="rounded-lg border border-mk-border p-4 space-y-1">
                  <p className="text-sm font-semibold text-mk-text">{br.name}</p>
                  <p className="text-xs text-mk-muted">{br.location} · {ui.managerPrefix} {br.manager}</p>
                  <p className="text-xs font-medium text-mk-primary font-latin tabular-nums">{br.activeListings} {ui.activeListingsSuffix}</p>
                </div>
              ))}
            </div>

            {lowStockItems.length > 0 && (
              <div className="rounded-lg bg-mk-warn-bg text-mk-warn-text px-4 py-2.5 text-xs">
                {ui.lowStockAlertPrefix} {lowStockItems.map((i) => `${i.sku} (${i.quantity} ${ui.leftWord})`).join(', ')}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-mk-border text-xs text-mk-muted">
                  <tr>
                    <th className="py-2 pr-4 font-medium">{ui.thSku}</th>
                    <th className="py-2 pr-4 font-medium">{ui.thProduct}</th>
                    <th className="py-2 pr-4 font-medium">{ui.thPrice}</th>
                    <th className="py-2 pr-4 font-medium">{ui.thQty}</th>
                    <th className="py-2 font-medium text-right">{ui.thStockAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mk-divider">
                  {filteredInventory.map((item) => {
                    const low = item.quantity <= item.lowStockThreshold;
                    return (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-latin text-xs text-mk-muted">{item.sku}</td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-mk-text">{item.name}</p>
                          <p className="text-xs text-mk-muted">{item.variant}</p>
                        </td>
                        <td className="py-3 pr-4 font-latin tabular-nums text-mk-text">{formatEtb(item.unitPriceEtb, lang)}</td>
                        <td className={`py-3 pr-4 font-latin tabular-nums font-semibold ${low ? 'text-mk-warn-text' : 'text-mk-primary'}`}>
                          {item.quantity} {low ? ui.lowTag : ''}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                          <button type="button" onClick={() => onAdjustStock(item.id, -1, 'Branch dispatch')} className="px-2.5 py-1 rounded border border-mk-border-strong text-xs cursor-pointer">-1</button>
                          <button type="button" onClick={() => onAdjustStock(item.id, 5, 'Restock delivery')} className="px-2.5 py-1 rounded border border-mk-primary text-mk-primary text-xs font-medium cursor-pointer">+5</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-mk-border">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!branchName || !branchLoc) return;
                  await onAddBranch({ name: branchName, location: branchLoc, manager: branchMgr });
                  setBranchName(''); setBranchLoc(''); setBranchMgr('');
                }}
                className="space-y-2.5"
              >
                <p className="text-sm font-semibold text-mk-text">{ui.addBranchTitle}</p>
                <input type="text" required value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder={ui.branchNamePlaceholder} className="w-full rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" required value={branchLoc} onChange={(e) => setBranchLoc(e.target.value)} placeholder={ui.locationShortPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                  <input type="text" value={branchMgr} onChange={(e) => setBranchMgr(e.target.value)} placeholder={ui.managerShortPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                </div>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-mk-primary text-white text-xs font-semibold cursor-pointer">{ui.addBranchBtn}</button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!skuCode || !skuName) return;
                  await onAddSku({
                    sku: skuCode,
                    name: skuName,
                    variant: skuVariant || 'Standard',
                    branchId: branchFilter === 'all' ? snapshot.branches[0]?.id || 'br-bole' : branchFilter,
                    quantity: Number(skuQty || 0),
                    lowStockThreshold: 4,
                    unitPriceEtb: Number(skuPrice || 0),
                  });
                  setSkuCode(''); setSkuName(''); setSkuVariant('');
                }}
                className="space-y-2.5"
              >
                <p className="text-sm font-semibold text-mk-text">{ui.addSkuTitle}</p>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" required value={skuCode} onChange={(e) => setSkuCode(e.target.value)} placeholder={ui.skuCodePlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs font-latin uppercase" />
                  <input type="text" required value={skuName} onChange={(e) => setSkuName(e.target.value)} placeholder={ui.productNamePlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                  <input type="text" value={skuVariant} onChange={(e) => setSkuVariant(e.target.value)} placeholder={ui.variantPlaceholder} className="rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min={0} value={skuQty} onChange={(e) => setSkuQty(e.target.value)} placeholder={ui.qtyPlaceholder} className="rounded-lg border border-mk-border-strong px-2.5 py-1.5 text-xs tabular-nums" />
                    <input type="number" min={0} value={skuPrice} onChange={(e) => setSkuPrice(e.target.value)} placeholder="ETB" className="rounded-lg border border-mk-border-strong px-2.5 py-1.5 text-xs tabular-nums" />
                  </div>
                </div>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-mk-primary text-white text-xs font-semibold cursor-pointer">{ui.addSkuBtn}</button>
              </form>
            </div>

            <div className="pt-4 border-t border-mk-border space-y-2">
              <p className="text-sm font-semibold text-mk-text">{ui.stockHistoryTitle}</p>
              <div className="divide-y divide-mk-divider max-h-48 overflow-y-auto text-xs">
                {snapshot.stockMovements.slice(0, 12).map((mov) => (
                  <div key={mov.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-latin">
                      <strong>{mov.sku}</strong> · {mov.delta > 0 ? `+${mov.delta}` : mov.delta} · {mov.reason}
                    </span>
                    <span className="text-mk-muted font-latin">{mov.actor} · {mov.createdAt.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      <section className="bg-white rounded-xl border border-mk-border p-6 space-y-3">
        <h2 className="text-base font-semibold text-mk-text">{ui.jobAppsTitle} ({snapshot.jobApplications.length})</h2>
        <div className="divide-y divide-mk-divider">
          {snapshot.jobApplications.map((app) => (
            <div key={app.id} className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs">
              <div className="space-y-1 max-w-xl">
                <p className="font-semibold text-mk-text">{app.applicantName} · {app.phone} · CV: {app.cvReference}</p>
                <p className="text-mk-primary font-medium">{app.listingTitle}</p>
                <p className="text-mk-muted">{app.coverNote}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-mk-body">{localizeStatus(app.status, ui)}</span>
                {app.status === 'submitted' && (
                  <>
                    <button type="button" onClick={() => onUpdateJobApp(app.id, 'shortlisted')} className="px-2.5 py-1 rounded bg-mk-secondary hover:bg-mk-secondary-hover text-white cursor-pointer">{ui.shortlistBtn}</button>
                    <button type="button" onClick={() => onUpdateJobApp(app.id, 'rejected')} className="px-2.5 py-1 rounded border border-mk-warn-text text-mk-warn-text cursor-pointer">{ui.declineBtn}</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-mk-text">{ui.lifecycleTitle}</h2>
          <span className="text-xs text-mk-muted font-latin tabular-nums">{snapshot.listings.length} {ui.totalWord}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-mk-border text-xs text-mk-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">{ui.thListing}</th>
                <th className="py-2 pr-4 font-medium">{ui.thPrice}</th>
                <th className="py-2 pr-4 font-medium">{ui.thViewsLeads}</th>
                <th className="py-2 pr-4 font-medium">{ui.thStatus}</th>
                <th className="py-2 font-medium text-right">{ui.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mk-divider">
              {snapshot.listings.map((item) => {
                const displayTitle = (lang === 'am' || lang === 'ti') && item.titleAm ? item.titleAm : item.title;
                return (
                  <tr key={item.id}>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={() => onOpenListing(item)} className="text-left font-medium text-mk-text hover:text-mk-primary cursor-pointer">
                          {displayTitle}
                        </button>
                        {item.featured && (
                          <span className="inline-flex items-center gap-1 rounded bg-mk-warn-bg px-1.5 py-0.5 text-[10px] font-semibold text-mk-warn-text whitespace-nowrap">
                            <Rocket className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>{bs.promotedBadge}{item.boostedUntil ? ` · ${bs.boostedUntilPrefix} ${item.boostedUntil}` : ''}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mk-muted font-latin">{item.listingCode} · {ui.expiresLabel} {item.expiresAt}</p>
                    </td>
                    <td className="py-3 pr-4 font-latin tabular-nums whitespace-nowrap">{formatEtb(item.priceEtb, lang)}</td>
                    <td className="py-3 pr-4 font-latin tabular-nums text-xs text-mk-muted">{fmtNum(item.views)} {ui.viewsLabel} · {fmtNum(item.leadsCount)} {ui.leadsWord}</td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`${ui.thStatus}: ${displayTitle}`}
                        value={item.status}
                        onChange={(e) => onUpdateListingStatus(item.id, e.target.value as ListingItem['status'])}
                        className="rounded-lg border border-mk-border-strong bg-white px-2.5 py-1 text-xs"
                      >
                        <option value="active">{ui.statusActive}</option>
                        <option value="sold">{ui.statusSold}</option>
                        <option value="rented">{ui.statusRented}</option>
                        <option value="closed">{ui.statusClosed}</option>
                        <option value="flagged">{ui.statusFlagged}</option>
                      </select>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap text-xs">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {boostMenuId === item.id ? (
                          <>
                            {([7, 14, 30] as const).map((days) => (
                              <button
                                key={days}
                                type="button"
                                onClick={async () => {
                                  await onBoostListing(item.id, days);
                                  setBoostMenuId(null);
                                }}
                                className="px-2 py-1 rounded bg-mk-accent text-[#1F1612] font-semibold cursor-pointer"
                              >
                                {days === 7 ? bs.boost7Days : days === 14 ? bs.boost14Days : bs.boost30Days}
                              </button>
                            ))}
                            {item.featured && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onBoostListing(item.id, 0);
                                  setBoostMenuId(null);
                                }}
                                className="px-2 py-1 rounded border border-mk-warn-text/50 text-mk-warn-text cursor-pointer"
                              >
                                {bs.stopBoostBtn}
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setBoostMenuId(item.id)}
                            className={`px-2.5 py-1 rounded font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              item.featured
                                ? 'bg-mk-warn-bg text-mk-warn-text border border-mk-accent/60'
                                : 'bg-mk-accent text-[#1F1612] hover:bg-mk-accent-hover'
                            }`}
                          >
                            <Rocket className="h-3 w-3" aria-hidden="true" />
                            <span>{bs.promoteBtn}</span>
                          </button>
                        )}
                        <button type="button" onClick={() => onEditListing(item)} className="px-2.5 py-1 rounded border border-mk-border-strong hover:border-mk-primary cursor-pointer">{ui.edit}</button>
                        <button type="button" onClick={() => onRenewListing(item.id)} className="px-2.5 py-1 rounded border border-mk-primary text-mk-primary cursor-pointer">{ui.renewBtn}</button>
                        <button type="button" onClick={() => onDeleteListing(item.id)} className="px-2.5 py-1 rounded border border-mk-warn-text/40 text-mk-warn-text cursor-pointer">{ui.delete}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-mk-border p-6 space-y-3">
          <h2 className="text-base font-semibold text-mk-text flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-mk-secondary" aria-hidden="true" />
            <span>{ui.otpTitle}</span>
          </h2>
          <p className="text-xs text-mk-muted">{ui.otpNote}</p>
          <div className="flex gap-2">
            <input type="tel" value={otpPhone} onChange={(e) => setOtpPhone(e.target.value)} className="flex-1 rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin" placeholder="+251911..." />
            <button type="button" onClick={async () => { const res = await onRequestOtp(otpPhone); setOtpStatus(res.ok ? `OTP: ${res.code}` : res.error || 'Error'); }} className="px-4 py-2 rounded-lg bg-mk-primary text-white text-xs font-semibold cursor-pointer whitespace-nowrap">{ui.sendOtpBtn}</button>
          </div>
          <div className="flex gap-2">
            <input type="text" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} className="flex-1 rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin tabular-nums" placeholder={ui.otpCodePlaceholder} />
            <button type="button" onClick={async () => { const res = await onVerifyOtp(otpPhone, otpCode); setOtpStatus(res.ok ? ui.otpVerifiedMsg : res.error || 'Failed'); }} className="px-4 py-2 rounded-lg border border-mk-primary text-mk-primary text-xs font-semibold cursor-pointer whitespace-nowrap">{ui.verifyBtn}</button>
          </div>
          {otpStatus && <p className="text-xs font-medium text-mk-primary font-latin">{otpStatus}</p>}
        </section>

        <section className="bg-white rounded-xl border border-mk-border p-6 space-y-3">
          <h2 className="text-base font-semibold text-mk-text">{ui.supportTicketTitle}</h2>
          <form onSubmit={handleTicketSubmit} className="space-y-2.5">
            <input type="text" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder={ui.ticketSubjectPlaceholder} className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm" />
            <textarea rows={2} value={ticketBody} onChange={(e) => setTicketBody(e.target.value)} placeholder={ui.ticketBodyPlaceholder} className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm" />
            <div className="flex items-center justify-between gap-2">
              <button type="submit" className="px-4 py-2 rounded-lg bg-mk-primary text-white text-xs font-semibold cursor-pointer">{ui.openTicketBtn}</button>
              {ticketDone && <span className="text-xs text-mk-primary font-medium">{ui.ticketSubmittedMsg}</span>}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
