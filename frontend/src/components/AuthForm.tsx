import { useState, type FormEvent } from 'react';
import { Icon } from './Icon';
import { uiClasses } from '../types';

export type AuthMode = 'signin' | 'signup';

export function AuthForm({
  initialMode = 'signin',
  kh = false,
  busy = false,
  showCampusId = false,
  prompt,
  onGoogle,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
}: {
  initialMode?: AuthMode;
  kh?: boolean;
  busy?: boolean;
  showCampusId?: boolean;
  prompt?: string;
  onGoogle: () => Promise<boolean>;
  onEmailSignIn: (email: string, password: string) => Promise<boolean>;
  onEmailSignUp: (input: {
    name: string;
    email: string;
    password: string;
    campusId?: string;
  }) => Promise<boolean>;
  onResetPassword: (email: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [campusId, setCampusId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const T = (en: string, km: string) => (kh ? km : en);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError('');
    setResetSent(false);

    if (!email.trim()) {
      setLocalError(T('Enter your email address.', 'សូមបញ្ចូលអ៊ីមែលរបស់អ្នក។'));
      return;
    }

    if (mode === 'signin') {
      if (!password) {
        setLocalError(T('Enter your password.', 'សូមបញ្ចូលពាក្យសម្ងាត់។'));
        return;
      }
      await onEmailSignIn(email, password);
      return;
    }

    if (!name.trim()) {
      setLocalError(T('Enter your full name.', 'សូមបញ្ចូលឈ្មោះពេញរបស់អ្នក។'));
      return;
    }
    if (password.length < 6) {
      setLocalError(
        T(
          'Password must be at least 6 characters.',
          'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។',
        ),
      );
      return;
    }
    if (password !== confirm) {
      setLocalError(T('Passwords do not match.', 'ពាក្យសម្ងាត់មិនដូចគ្នាទេ។'));
      return;
    }

    await onEmailSignUp({
      name: name.trim(),
      email: email.trim(),
      password,
      campusId: campusId.trim() || undefined,
    });
  };

  const handleForgot = async () => {
    setLocalError('');
    setResetSent(false);
    if (!email.trim()) {
      setLocalError(
        T(
          'Enter your email address above first to receive a reset link.',
          'សូមបញ្ចូលអ៊ីមែលរបស់អ្នកជាមុនសិន។',
        ),
      );
      return;
    }
    const ok = await onResetPassword(email);
    if (ok) setResetSent(true);
  };

  return (
    <div className="space-y-4">
      {prompt && (
        <p className="text-sm text-[#5d5342] dark:text-[#ddd1bc]">{prompt}</p>
      )}

      <div
        role="tablist"
        aria-label={T('Authentication mode', 'របៀបចូលប្រើ')}
        className="grid grid-cols-2 gap-1 rounded-full border border-white/70 bg-white/45 p-1 backdrop-blur-xl dark:border-white/12 dark:bg-white/[0.06]"
      >
        {(
          [
            { id: 'signin', label: T('Sign in', 'ចូលប្រើ') },
            { id: 'signup', label: T('Sign up', 'បង្កើតគណនី') },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            onClick={() => {
              setMode(tab.id);
              setLocalError('');
              setResetSent(false);
            }}
            className={`min-h-10 rounded-full text-sm font-semibold transition-all ${
              mode === tab.id
                ? 'border border-[#ead49a]/80 bg-gradient-to-b from-[#f8eccb]/95 to-[#efd89b]/85 text-[#4e3410] shadow-sm'
                : 'text-[#52493b] hover:bg-white/60 dark:text-[#e6dccb] dark:hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {localError && (
        <p role="alert" className="rounded-xl bg-[#f9e3de] px-3.5 py-2.5 text-sm text-[#752919]">
          {localError}
        </p>
      )}

      {resetSent && (
        <p
          role="status"
          className="rounded-xl bg-[#e6f3ea] px-3.5 py-2.5 text-sm text-[#1d4429]"
        >
          {T(
            'Password reset email sent. Check your inbox.',
            'បានផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់ឡើងវិញហើយ។',
          )}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {mode === 'signup' && (
          <>
            <label className="block text-sm font-semibold">
              {T('Full name', 'ឈ្មោះពេញ')}
              <input
                type="text"
                autoComplete="name"
                className={`${uiClasses.inputClass} mt-1 font-normal`}
                placeholder={T('e.g. Sokha Chan', 'ឧទាហរណ៍៖ ចាន់ សុខា')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
              />
            </label>
            {showCampusId && (
              <label className="block text-sm font-semibold">
                {T('Campus ID (optional)', 'អត្តលេខសាកលវិទ្យាល័យ (ស្រេចចិត្ត)')}
                <input
                  type="text"
                  className={`${uiClasses.inputClass} mt-1 font-normal`}
                  placeholder="e.g. STU-2026-0142"
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  maxLength={40}
                />
              </label>
            )}
          </>
        )}

        <label className="block text-sm font-semibold">
          {T('Email address', 'អាសយដ្ឋានអ៊ីមែល')}
          <input
            type="email"
            autoComplete="email"
            className={`${uiClasses.inputClass} mt-1 font-normal`}
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="block text-sm font-semibold">
          {T('Password', 'ពាក្យសម្ងាត់')}
          <div className="relative mt-1">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className={`${uiClasses.inputClass} pr-16 font-normal`}
              placeholder={mode === 'signup' ? T('At least 6 characters', 'យ៉ាងតិច ៦ តួអក្សរ') : '••••••••'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-2 px-2 text-xs font-semibold text-[#7a5610] hover:text-[#4e3410] dark:text-[#e8c264]"
            >
              {showPassword ? T('Hide', 'លាក់') : T('Show', 'បង្ហាញ')}
            </button>
          </div>
        </label>

        {mode === 'signup' && (
          <label className="block text-sm font-semibold">
            {T('Confirm password', 'បញ្ជាក់ពាក្យសម្ងាត់')}
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`${uiClasses.inputClass} mt-1 font-normal`}
              placeholder="••••••••"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </label>
        )}

        {mode === 'signin' && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleForgot()}
              className="text-xs font-semibold text-[#7a5610] hover:underline dark:text-[#e8c264]"
            >
              {T('Forgot password?', 'ភ្លេចពាក្យសម្ងាត់?')}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className={`${uiClasses.goldButton} w-full`}
        >
          {busy
            ? mode === 'signup'
              ? T('Creating account…', 'កំពុងបង្កើតគណនី…')
              : T('Signing in…', 'កំពុងចូលប្រើ…')
            : mode === 'signup'
              ? T('Create account', 'បង្កើតគណនី')
              : T('Sign in', 'ចូលប្រើ')}
        </button>
      </form>

      <div className="flex items-center gap-3 text-xs font-medium text-[#756a58] dark:text-[#cbbda5]">
        <span className="h-px flex-1 bg-[#dfd5c3] dark:bg-white/15" />
        <span>{T('or', 'ឬ')}</span>
        <span className="h-px flex-1 bg-[#dfd5c3] dark:bg-white/15" />
      </div>

      <button
        type="button"
        disabled={busy}
        className={`${uiClasses.lineButton} w-full`}
        onClick={() => void onGoogle()}
      >
        <Icon name="user" size={17} />
        {T('Continue with Google', 'បន្តជាមួយ Google')}
      </button>
    </div>
  );
}
