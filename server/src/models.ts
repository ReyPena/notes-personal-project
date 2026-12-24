import bcrypt from 'bcryptjs';
import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

const BCRYPT_ROUNDS = 12;

const userSchema = new Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    // Never returned by a query unless it is asked for by name.
    passwordHash: { type: String, required: true, select: false },
    birthDate: { type: String, default: null },
    gender: { type: String, default: null },
  },
  { timestamps: true },
);

const bookSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    topic: { type: String, default: '' },
  },
  { timestamps: true },
);

const blockSchema = new Schema(
  {
    language: { type: String, enum: ['text', 'html', 'css', 'javascript'], required: true },
    text: { type: String, default: '' },
  },
  { _id: false },
);

const noteSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    name: { type: String, required: true },
    tags: { type: [String], default: [] },
    content: { type: [blockSchema], default: [] },
  },
  { timestamps: true },
);
noteSchema.index({ owner: 1, book: 1 });

export const User = model('User', userSchema);
export const Book = model('Book', bookSchema);
export const Note = model('Note', noteSchema);

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export type BookDoc = HydratedDocument<InferSchemaType<typeof bookSchema>>;
export type NoteDoc = HydratedDocument<InferSchemaType<typeof noteSchema>>;

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);

// Compared against when an account does not exist, so that a sign-in attempt
// takes the same time either way and does not reveal which emails are registered.
const placeholderHash = hashPassword('no account uses this');

export async function passwordMatches(password: string, hash: string | undefined) {
  const matches = await bcrypt.compare(password, hash ?? (await placeholderHash));
  return hash !== undefined && matches;
}
