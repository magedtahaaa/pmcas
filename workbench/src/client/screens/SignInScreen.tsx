import { translate } from '../localize.ts';
import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import { User } from '../../shared/types.ts';

interface AuthStatusResponse {
  demoMode: boolean;
  storageMode: string;
  adminPasscodeConfigured: boolean;
  needsFirstRunClaim: boolean;
  setupTokenRequired?: boolean;
  geminiConfigured: boolean;
  geminiEnabled: boolean;
  demoPersonas: Array<{
    id: string;
    name: string;
    email: string;
    roleLabel: string;
    clientName?: string | null;
  }>;
}

interface SignInScreenProps {
  onAuthenticated: (user: User, token?: string) => void | Promise<void>;
  sessionNotice?: string | null;
}

export function SignInScreen({ onAuthenticated, sessionNotice }: SignInScreenProps) {
  const [status, setStatus] = useState<AuthStatusResponse | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimSetupToken, setClaimSetupToken] = useState('');
  const [error, setError] = useState<string | null>(sessionNotice ?? null);
  const [busy, setBusy] = useState(false);

  const loadStatus = async () => {
    try {
      const data = await apiFetch<AuthStatusResponse>('/api/auth/status');
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach PMCAS server.');
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleDemoSignIn = async (userId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: User; token?: string }>('/api/auth/demo-signin', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      await onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: User; token?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: User; token?: string }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({ password: claimPassword, name: claimName, email: claimEmail,
          ...(status?.setupTokenRequired ? { setupToken: claimSetupToken } : {}) }),
      });
      await onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to claim admin passcode.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="pmcas-signin-intro flex flex-col justify-center rounded-xl p-7 sm:p-9 lg:p-11 min-h-[22rem]">
          <a href="/" className="mb-8 inline-flex items-center gap-3 self-start">
            <img src="/brand/pmcas-icon.png" alt="" width={36} height={36} className="pmcas-brand-icon shrink-0" />
            <span className="font-display text-base font-semibold">{translate("PMCAS")}</span>
          </a>
          <h1 className="text-3xl sm:text-4xl font-semibold leading-tight text-[#f2f5f4]">
            {translate("Sign in to Audit Workbench")}
              </h1>
          <span aria-hidden="true" className="mt-6 h-0.5 w-12 rounded-full bg-primary shadow-[0_0_14px_#f07a32]" />
          <p className="mt-5 text-sm leading-relaxed text-[#9aa9a7]">
            {translate("Review campaign data, investigate conversion gaps, and share audit reports.")}
              </p>
          <ul className="mt-8 space-y-3 text-sm text-[#d5dddb]">
            {["Evidence behind every finding", "Draft findings you approve", "Reports pinned to their data"].map((line) => (
              <li key={line} className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{translate(line)}</li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">{translate('New to PMCAS?')} <a className="font-medium text-primary hover:underline" href="/sign-up">{translate('Create a client account')}</a></p>
          {error && (
            <div
              role="alert"
              className="mb-6 border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 rounded-lg text-sm text-red-800 dark:text-red-200"
            >
              {translate(error)}
            </div>
          )}

          {/* Synthetic Preview Personas */}
          {status?.demoMode && <section className="mb-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <UserCheck className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <h2>{translate("Demo accounts")}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {translate("Separate practice workspace with synthetic data. Choose a scoped persona to verify role boundaries, client isolation, and export grants.")}
              </p>

            <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
              {status?.demoPersonas.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                      {translate(p.roleLabel)}{p.clientName ? <> · <bdi>{p.clientName}</bdi></> : null} · <bdi>{p.email}</bdi>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoSignIn(p.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md hover:border-primary hover:text-primary transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{translate("Sign in")}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {!status && (
                <div className="px-4 py-6 text-xs text-slate-500">{translate("Loading available personas...")}</div>
              )}
            </div>
          </section>}

          {/* Standard Passcode / First-Run Admin Claim */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <KeyRound className="h-4 w-4 text-slate-700 dark:text-slate-300" aria-hidden="true" />
                <h2>{translate("Operator Credentials")}
              </h2>
              </div>
              <form onSubmit={handleCredentialLogin} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="signin-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {translate("Work email")}
              </label>
                  <input
                    id="signin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="signin-pass" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {translate("Passcode")}
              </label>
                  <input
                    id="signin-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={translate("Enter operator passcode")}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className={`w-full px-4 py-2 min-h-[40px] text-xs font-medium rounded-md cursor-pointer ${
                    status?.needsFirstRunClaim
                      ? 'border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      : 'bg-primary text-on-primary hover:bg-primary-hover'
                  }`}
                >
                  {translate("Sign in with passcode")}
              </button>
              </form>
            </div>

            {status?.needsFirstRunClaim && (
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <h3>{translate("Create your workspace account")}</h3>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {translate("Create the local administrator account. Use it to sign in and set up your first client.")}
              </p>
                <form onSubmit={handleClaimAdmin} className="mt-3 space-y-3">
                  {status.setupTokenRequired && (
                    <label className="block text-xs">{translate("Setup code")}<input required type="password" autoComplete="off" maxLength={200} value={claimSetupToken}
                        onChange={(e) => setClaimSetupToken(e.target.value)}
                        className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:bg-slate-950" />
                    </label>
                  )}
                  <label className="block text-xs">{translate("Name")}<input required autoComplete="name" maxLength={100} value={claimName}
                      onChange={(e) => setClaimName(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:bg-slate-950" />
                  </label>
                  <label className="block text-xs">{translate("Account email")}<input required type="email" autoComplete="email" value={claimEmail}
                      onChange={(e) => setClaimEmail(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:bg-slate-950" />
                  </label>
                  <input
                    type="password"
                    minLength={12} autoComplete="new-password"
                    required
                    aria-label={translate("Create passcode")}
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    placeholder={translate("At least 12 characters")}
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-3 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover whitespace-nowrap cursor-pointer"
                  >
                    {translate("Create account")}
              </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
