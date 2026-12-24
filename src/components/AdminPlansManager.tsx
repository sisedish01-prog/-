import { useState } from 'react';
import { Check, Edit3, Plus, Power, Star, Trash2, X } from 'lucide-react';
import type { LanguageCode, PlanOption } from '../types';
import { formatEtb } from '../utils/format';

interface AdminPlansManagerProps {
  lang: LanguageCode;
  plans: PlanOption[];
  plansEnabled: boolean;
  onTogglePlansEnabled: (enabled: boolean) => Promise<void>;
  onCreatePlan: (payload: Omit<PlanOption, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePlan: (id: string, payload: Partial<PlanOption>) => Promise<{ ok: boolean; error?: string }>;
  onDeletePlan: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

interface PlanFormState {
  nameEn: string;
  nameAm: string;
  priceEtb: string;
  period: string;
  listingLimit: string;
  listingLimitAm: string;
  boostCredits: string;
  featuresText: string;
  featuresAmText: string;
  highlighted: boolean;
  active: boolean;
}

const EMPTY_FORM: PlanFormState = {
  nameEn: '',
  nameAm: '',
  priceEtb: '500',
  period: '/month',
  listingLimit: '20 active listings',
  listingLimitAm: '20 ንቁ ማስታወቂያዎች',
  boostCredits: '2',
  featuresText: '0% transaction commission\nDirect phone & message leads',
  featuresAmText: '0% የሽያጭ ኮሚሽን\nቀጥተኛ ስልክ እና መልዕክት',
  highlighted: false,
  active: true,
};

export function AdminPlansManager({
  lang,
  plans,
  plansEnabled,
  onTogglePlansEnabled,
  onCreatePlan,
  onUpdatePlan,
  onDeletePlan,
}: AdminPlansManagerProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setMsg(null);
  }

  function openEdit(plan: PlanOption) {
    setEditingId(plan.id);
    setForm({
      nameEn: plan.nameEn,
      nameAm: plan.nameAm,
      priceEtb: String(plan.priceEtb),
      period: plan.period,
      listingLimit: plan.listingLimit,
      listingLimitAm: plan.listingLimitAm || plan.listingLimit,
      boostCredits: String(plan.boostCredits),
      featuresText: plan.features.join('\n'),
      featuresAmText: (plan.featuresAm && plan.featuresAm.length > 0 ? plan.featuresAm : plan.features).join('\n'),
      highlighted: Boolean(plan.highlighted),
      active: plan.active !== false,
    });
    setShowForm(true);
    setMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nameEn.trim() && !form.nameAm.trim()) {
      setMsg({ ok: false, text: isAm ? 'እባክዎ የእቅዱን ስም ያስገቡ።' : 'Please enter a plan name.' });
      return;
    }
    setBusy(true);
    const features = form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean);
    const featuresAm = form.featuresAmText.split('\n').map((s) => s.trim()).filter(Boolean);
    const payload: Omit<PlanOption, 'id'> = {
      nameEn: form.nameEn.trim() || form.nameAm.trim(),
      nameAm: form.nameAm.trim() || form.nameEn.trim(),
      priceEtb: Math.max(0, Math.round(Number(form.priceEtb || 0))),
      period: form.period.trim() || '/month',
      listingLimit: form.listingLimit.trim() || '10 active listings',
      listingLimitAm: form.listingLimitAm.trim() || form.listingLimit.trim(),
      boostCredits: Math.max(0, Math.round(Number(form.boostCredits || 0))),
      features: features.length > 0 ? features : ['0% transaction commission'],
      featuresAm: featuresAm.length > 0 ? featuresAm : features.length > 0 ? features : ['0% የሽያጭ ኮሚሽን'],
      highlighted: form.highlighted,
      active: form.active,
    };
    const res = editingId
      ? await onUpdatePlan(editingId, payload)
      : await onCreatePlan(payload);
    setBusy(false);
    if (res.ok) {
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setMsg({
        ok: true,
        text: editingId
          ? (isAm ? 'እቅዱ በተሳካ ሁኔታ ተዘምኗል።' : 'Plan updated successfully.')
          : (isAm ? 'አዲስ እቅድ ተጨምሯል።' : 'New plan added successfully.'),
      });
    } else {
      setMsg({ ok: false, text: res.error || (isAm ? 'ማስቀመጥ አልተቻለም።' : 'Could not save plan.') });
    }
  }

  return (
    <section className="bg-white rounded-xl border border-mk-border p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-mk-text">
            {isAm ? 'የእቅዶች (Plans) አስተዳደር — የአድሚን ቁጥጥር' : 'Plans Management (Admin Control)'}
          </h2>
          <p className="text-xs text-mk-muted">
            {isAm
              ? 'የእቅዶች ገጽን በሙሉ አክቲቭ/ዲአክቲቭ ያድርጉ፣ እንዲሁም አዲስ እቅድ ይጨምሩ ወይም ያስተካክሉ።'
              : 'Activate or deactivate the public Plans module, and add, edit, toggle, or delete subscription plans.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onTogglePlansEnabled(!plansEnabled)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
              plansEnabled
                ? 'bg-mk-secondary border-mk-secondary text-white hover:bg-mk-secondary-hover'
                : 'bg-mk-bg border-mk-border-strong text-mk-text hover:border-mk-primary'
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {plansEnabled
                ? (isAm ? 'እቅዶች፡ አክቲቭ (ክፍት)' : 'Plans: Active')
                : (isAm ? 'እቅዶች፡ ዲአክቲቭ (ዝግ)' : 'Plans: Deactive')}
            </span>
          </button>

          <button
            type="button"
            onClick={openNew}
            className="px-3.5 py-2 rounded-lg bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
            <span>{isAm ? 'አዲስ እቅድ ጨምር' : 'Add Plan'}</span>
          </button>
        </div>
      </div>

      {!plansEnabled && (
        <div className="rounded-lg bg-mk-warn-bg text-mk-warn-text px-4 py-2.5 text-xs">
          {isAm
            ? 'የእቅዶች ገጽ ለጊዜው ዲአክቲቭ (ዝግ) ስለሆነ በዋናው ሜኑ ላይ ለተጠቃሚዎች አይታይም።'
            : 'The Plans page is currently deactivated and hidden from public navigation.'}
        </div>
      )}

      {msg && (
        <p className={`rounded-lg px-3.5 py-2 text-xs font-medium ${msg.ok ? 'bg-mk-primary-soft text-mk-primary' : 'bg-mk-warn-bg text-mk-warn-text'}`}>
          {msg.text}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-mk-primary/30 bg-mk-bg/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-mk-text">
              {editingId
                ? (isAm ? 'እቅድ አስተካክል' : 'Edit Plan')
                : (isAm ? 'አዲስ እቅድ ፍጠር' : 'Create New Plan')}
            </p>
            <button type="button" onClick={() => setShowForm(false)} className="p-1 text-mk-muted hover:text-mk-text cursor-pointer" aria-label={isAm ? 'ዝጋ' : 'Close'}>
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'ስም (አማርኛ)' : 'Name (Amharic)'}</span>
              <input type="text" required value={form.nameAm} onChange={(e) => setForm((f) => ({ ...f, nameAm: e.target.value }))} placeholder="ለምሳሌ፡ ፕላቲነም" className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'ስም (English)' : 'Name (English)'}</span>
              <input type="text" required value={form.nameEn} onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))} placeholder="e.g. Platinum" className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 font-latin" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'ዋጋ (ብር / ETB)' : 'Price (ETB)'}</span>
              <input type="number" min={0} required value={form.priceEtb} onChange={(e) => setForm((f) => ({ ...f, priceEtb: e.target.value }))} className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 font-latin tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'የBoost ክሬዲት' : 'Boost Credits'}</span>
              <input type="number" min={0} value={form.boostCredits} onChange={(e) => setForm((f) => ({ ...f, boostCredits: e.target.value }))} className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 font-latin tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'የማስታወቂያ ገደብ (አማርኛ)' : 'Listing Limit (AM)'}</span>
              <input type="text" value={form.listingLimitAm} onChange={(e) => setForm((f) => ({ ...f, listingLimitAm: e.target.value }))} placeholder="50 ንቁ ማስታወቂያዎች" className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'የማስታወቂያ ገደብ (EN)' : 'Listing Limit (EN)'}</span>
              <input type="text" value={form.listingLimit} onChange={(e) => setForm((f) => ({ ...f, listingLimit: e.target.value }))} placeholder="50 active listings" className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 font-latin" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'ጊዜ (Period)' : 'Billing Period'}</span>
              <input type="text" value={form.period} onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))} placeholder="/month" className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 font-latin" />
            </label>
            <div className="flex items-end gap-4 pb-1.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="accent-mk-secondary h-4 w-4" />
                <span className="font-medium text-mk-text">{isAm ? 'አክቲቭ' : 'Active'}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.highlighted} onChange={(e) => setForm((f) => ({ ...f, highlighted: e.target.checked }))} className="accent-mk-primary h-4 w-4" />
                <span className="font-medium text-mk-text">{isAm ? 'ተመራጭ' : 'Featured'}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'ጥቅሞች በአማርኛ (በአንድ መስመር አንድ)' : 'Features (Amharic, one per line)'}</span>
              <textarea rows={3} value={form.featuresAmText} onChange={(e) => setForm((f) => ({ ...f, featuresAmText: e.target.value }))} className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="text-mk-muted font-medium">{isAm ? 'ጥቅሞች በEnglish (በአንድ መስመር አንድ)' : 'Features (English, one per line)'}</span>
              <textarea rows={3} value={form.featuresText} onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))} className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 font-latin" />
            </label>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-mk-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{editingId ? (isAm ? 'ለውጥ አስቀምጥ' : 'Save Changes') : (isAm ? 'እቅድ ጨምር' : 'Create Plan')}</span>
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-3.5 py-2 rounded-lg border border-mk-border-strong bg-white text-xs font-medium text-mk-body cursor-pointer">
              {isAm ? 'ሰርዝ' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const isActive = plan.active !== false;
          return (
            <div
              key={plan.id}
              className={`rounded-xl border p-4 flex flex-col gap-3 transition-opacity ${
                isActive ? 'bg-white border-mk-border' : 'bg-mk-bg/70 border-dashed border-mk-border-strong opacity-75'
              } ${plan.highlighted && isActive ? 'ring-1 ring-mk-primary/30 border-mk-primary' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-mk-text truncate">{isAm ? plan.nameAm : plan.nameEn}</p>
                    {plan.highlighted && <Star className="h-3.5 w-3.5 text-mk-accent fill-mk-accent shrink-0" aria-hidden="true" />}
                  </div>
                  <p className="text-xs text-mk-muted font-latin truncate">{plan.nameEn}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${isActive ? 'bg-mk-secondary/15 text-mk-secondary' : 'bg-mk-warn-bg text-mk-warn-text'}`}>
                  {isActive ? (isAm ? 'አክቲቭ' : 'Active') : (isAm ? 'ዲአክቲቭ' : 'Deactive')}
                </span>
              </div>

              <div>
                <p className="text-xl font-bold text-mk-text font-latin tabular-nums">
                  {plan.priceEtb === 0 ? (isAm ? 'ነፃ' : 'Free') : formatEtb(plan.priceEtb, lang)}
                  {plan.priceEtb > 0 && <span className="text-[11px] font-normal text-mk-muted"> {plan.period}</span>}
                </p>
                <p className="text-[11px] text-mk-muted mt-0.5">
                  {isAm ? (plan.listingLimitAm || plan.listingLimit) : plan.listingLimit} · {plan.boostCredits} Boost
                </p>
              </div>

              <div className="mt-auto pt-2 border-t border-mk-divider flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onUpdatePlan(plan.id, { active: !isActive })}
                  className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                    isActive
                      ? 'border-mk-warn-text/40 text-mk-warn-text hover:bg-mk-warn-bg'
                      : 'border-mk-secondary text-mk-secondary hover:bg-mk-secondary/10'
                  }`}
                >
                  {isActive ? (isAm ? 'ዲአክቲቭ' : 'Deactivate') : (isAm ? 'አክቲቭ' : 'Activate')}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(plan)}
                  className="px-2.5 py-1 rounded border border-mk-border-strong text-mk-text hover:border-mk-primary inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="h-3 w-3" aria-hidden="true" />
                  <span>{isAm ? 'ኤዲት' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePlan(plan.id)}
                  aria-label={`${isAm ? 'ሰርዝ' : 'Delete'} ${plan.nameEn}`}
                  className="ml-auto p-1 rounded text-mk-warn-text hover:bg-mk-warn-bg cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
