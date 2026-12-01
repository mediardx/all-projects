import { z } from 'zod';

export const passwordMinLength = 12;
const email = z.string().trim()
  .min(1, 'Enter your email address.')
  .max(254, 'Enter an email address with 254 characters or fewer.')
  .pipe(z.email('Enter a valid email address.'))
  .transform((value) => value.toLowerCase());

const password = z.string()
  .min(1, 'Enter your password.')
  .max(128, 'Use 128 characters or fewer.');

export const loginSchema = z.strictObject({ email, password });

export const signupSchema = z.strictObject({
  name: z.string().trim()
    .min(1, 'Enter your name.')
    .max(80, 'Enter a name with 80 characters or fewer.'),
  email,
  password: password.refine(
    (value) => !value || value.length >= passwordMinLength,
    `Use at least ${passwordMinLength} characters.`,
  ),
});

export type Credentials = z.infer<typeof loginSchema>;
export type Signup = z.infer<typeof signupSchema>;
export type Account = { name: string; email: string };
export type AuthField = keyof Signup;
export type FieldErrors = Partial<Record<AuthField, string>>;
export type AuthError = { message: string; fields?: FieldErrors };

export function getFieldErrors(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (field === 'name' || field === 'email' || field === 'password') {
      fields[field] ??= issue.message;
    }
  }
  return fields;
}
