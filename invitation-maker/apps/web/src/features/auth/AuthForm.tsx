import { getFieldErrors, loginSchema, passwordMinLength, signupSchema } from '@kindred/contracts';
import type { Account, AuthField, FieldErrors, Signup } from '@kindred/contracts';
import { Eye, EyeOff } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { authApi, AuthRequestError } from './auth-api';

type Props = {
  mode: 'login' | 'signup';
  onAuthenticated: (account: Account) => void;
};

export function AuthForm({ mode, onAuthenticated }: Props) {
  const isSignup = mode === 'signup';
  const [values, setValues] = useState<Signup>({ name: '', email: '', password: '' });
  const [fields, setFields] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setSubmitting] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const mounted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  function update(field: AuthField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setFields((previous) => ({ ...previous, [field]: undefined }));
    setMessage('');
  }

  function showErrors(errors: FieldErrors) {
    setFields(errors);
    const first = (['name', 'email', 'password'] as const).find((field) => errors[field]);
    if (first) {
      const element = form.current?.elements.namedItem(first);
      if (element instanceof HTMLInputElement) element.focus();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setMessage('');
    const credentials = { email: values.email, password: values.password };
    const submission = isSignup
      ? { mode: 'signup' as const, result: signupSchema.safeParse(values) }
      : { mode: 'login' as const, result: loginSchema.safeParse(credentials) };
    if (!submission.result.success) {
      showErrors(getFieldErrors(submission.result.error));
      return;
    }

    setFields({});
    setSubmitting(true);
    try {
      const { account } = submission.mode === 'signup'
        ? await authApi.signup(submission.result.data)
        : await authApi.login(submission.result.data);
      onAuthenticated(account);
    } catch (error) {
      const requestError = error instanceof AuthRequestError ? error : null;
      const errors = requestError?.fields ?? {};
      setSubmitting(false);
      setMessage(Object.keys(errors).length ? '' : (requestError?.message ?? 'We couldn’t reach Kindred. Please try again.'));
      requestAnimationFrame(() => showErrors(errors));
    }
  }

  function field(name: AuthField, label: string, placeholder: string, autoComplete: string) {
    const passwordField = name === 'password';
    const hint = passwordField && isSignup;
    const describedBy = [fields[name] && `${name}-error`, hint && 'password-hint'].filter(Boolean).join(' ');

    return (
      <div className="field">
        <label htmlFor={name}>{label}</label>
        <div className="input-wrap">
          <input
            id={name}
            name={name}
            type={passwordField && !showPassword ? 'password' : name === 'email' ? 'email' : 'text'}
            value={values[name]}
            onChange={(event) => update(name, event.target.value)}
            placeholder={placeholder}
            autoComplete={autoComplete}
            autoCapitalize={name === 'name' ? 'words' : 'none'}
            spellCheck={false}
            required
            readOnly={isSubmitting}
            aria-invalid={fields[name] ? true : undefined}
            aria-describedby={describedBy || undefined}
          />
          {passwordField && (
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
            </button>
          )}
        </div>
        {fields[name] && <p className="field-error" id={`${name}-error`} role="alert">{fields[name]}</p>}
        {hint && <p className="field-hint" id="password-hint">At least {passwordMinLength} characters.</p>}
      </div>
    );
  }

  return (
    <section className="form-content" aria-labelledby="auth-title" ref={(section) => {
      if (section && !mounted.current) {
        mounted.current = true;
        if (document.activeElement !== document.body) heading.current?.focus({ preventScroll: true });
      }
    }}>
      <p className="eyebrow">{isSignup ? 'Create an account' : 'Account login'}</p>
      <h1 id="auth-title" tabIndex={-1} ref={heading}>
        {isSignup ? <>Make it <em>yours.</em></> : <>Welcome <em>back.</em></>}
      </h1>
      <p className="intro">
        {isSignup ? 'Sign up to start creating your invitations.' : 'Log in to your invitation studio.'}
      </p>

      <form ref={form} noValidate onSubmit={submit} aria-busy={isSubmitting}>
        {isSignup && field('name', 'Full name', 'Your full name', 'name')}
        {field('email', 'Email address', 'you@example.com', isSignup ? 'email' : 'username')}
        {field('password', 'Password', isSignup ? 'Create a password' : 'Enter your password', isSignup ? 'new-password' : 'current-password')}
        {message && <p className="form-error" role="alert">{message}</p>}
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? isSignup ? 'Creating account…' : 'Logging in…'
            : isSignup ? 'Create account' : 'Log in'}
        </button>
      </form>
    </section>
  );
}
