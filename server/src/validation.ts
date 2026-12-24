import { z } from 'zod';
import { sanitizeRichText } from './sanitize.ts';

const requiredText = (label: string, max: number) =>
  z
    .string(`${label} is required.`)
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} can be at most ${max} characters.`);

const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters.`).default('');

const password = z
  .string('Password is required.')
  .min(10, 'Use at least 10 characters for the password.')
  // bcrypt ignores everything after 72 bytes.
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use at most 72 characters for the password.');

const names = {
  firstName: requiredText('First name', 60),
  lastName: requiredText('Last name', 60),
};

export const registerInput = z.object({
  ...names,
  email: z
    .string('Email is required.')
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email('Enter a valid email address.')),
  password,
  birthDate: z.iso.date('Enter a valid date.').nullish().transform((value) => value ?? null),
  gender: z
    .enum(['Male', 'Female', 'Other'])
    .nullish()
    .transform((value) => value ?? null),
});

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().max(200),
});

export const profileInput = z.object(names);
export const deleteAccountInput = z.object({ password: z.string().max(200) });

export const bookInput = z.object({
  name: requiredText('Name', 80),
  description: optionalText('Description', 300),
  topic: optionalText('Topic', 40),
});

const block = z.discriminatedUnion('language', [
  z.object({
    language: z.literal('text'),
    text: z.string().max(200_000, 'A text block is too long.').transform(sanitizeRichText),
  }),
  // Code is stored exactly as typed. It is only ever shown as text in an editor.
  z.object({
    language: z.enum(['html', 'css', 'javascript']),
    text: z.string().max(200_000, 'A snippet is too long.'),
  }),
]);

export const noteInput = z.object({
  name: requiredText('Name', 120),
  tags: z
    .array(z.string().trim().min(1).max(30, 'A tag can be at most 30 characters.'))
    .max(10, 'Use at most 10 tags.')
    .default([])
    .transform((tags) => [...new Set(tags)]),
  content: z.array(block).max(50, 'A note can have at most 50 blocks.').default([]),
});
