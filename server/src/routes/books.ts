import { Router } from 'express';
import { isObjectIdOrHexString, type Types } from 'mongoose';
import { notFound } from '../errors.ts';
import { Book, Note, type BookDoc, type NoteDoc } from '../models.ts';
import { currentUser, requireUser } from '../session.ts';
import { bookInput, noteInput } from '../validation.ts';

const bookJson = (book: BookDoc, noteCount: number) => ({
  id: book.id as string,
  name: book.name,
  description: book.description,
  topic: book.topic,
  noteCount,
  createdAt: book.createdAt,
  updatedAt: book.updatedAt,
});

const noteSummaryJson = (note: NoteDoc) => ({
  id: note.id as string,
  bookId: note.book.toString(),
  name: note.name,
  tags: note.tags,
  createdAt: note.createdAt,
  updatedAt: note.updatedAt,
});

const noteJson = (note: NoteDoc) => ({
  ...noteSummaryJson(note),
  content: note.content.map(({ language, text }) => ({ language, text })),
});

// Every lookup includes the owner. Someone else's book or note is answered the
// same way as one that does not exist.
async function findBook(id: string, owner: Types.ObjectId) {
  const book = isObjectIdOrHexString(id) ? await Book.findOne({ _id: id, owner }) : null;
  if (!book) throw notFound('Notebook');
  return book;
}

async function findNote(id: string, owner: Types.ObjectId) {
  const note = isObjectIdOrHexString(id) ? await Note.findOne({ _id: id, owner }) : null;
  if (!note) throw notFound('Note');
  return note;
}

export function bookRoutes() {
  const router = Router();
  router.use(['/books', '/notes'], requireUser);

  router.get('/books', async (_req, res) => {
    const owner = currentUser(res)._id;
    const [books, counts] = await Promise.all([
      Book.find({ owner }).sort({ createdAt: 1 }),
      Note.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { owner } },
        { $group: { _id: '$book', count: { $sum: 1 } } },
      ]),
    ]);
    const countById = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
    res.json(books.map((book) => bookJson(book, countById.get(book.id) ?? 0)));
  });

  router.post('/books', async (req, res) => {
    const book = await Book.create({ ...bookInput.parse(req.body), owner: currentUser(res)._id });
    res.status(201).json(bookJson(book, 0));
  });

  router
    .route('/books/:id')
    .get(async (req, res) => {
      const book = await findBook(req.params.id, currentUser(res)._id);
      res.json(bookJson(book, await Note.countDocuments({ book: book._id })));
    })
    .put(async (req, res) => {
      const book = await findBook(req.params.id, currentUser(res)._id);
      book.set(bookInput.parse(req.body));
      await book.save();
      res.json(bookJson(book, await Note.countDocuments({ book: book._id })));
    })
    .delete(async (req, res) => {
      const book = await findBook(req.params.id, currentUser(res)._id);
      await Note.deleteMany({ book: book._id });
      await book.deleteOne();
      res.status(204).end();
    });

  router
    .route('/books/:id/notes')
    .get(async (req, res) => {
      const owner = currentUser(res)._id;
      const book = await findBook(req.params.id, owner);
      const notes = await Note.find({ owner, book: book._id })
        .select('-content')
        .sort({ updatedAt: -1 });
      res.json(notes.map(noteSummaryJson));
    })
    .post(async (req, res) => {
      const owner = currentUser(res)._id;
      const book = await findBook(req.params.id, owner);
      const note = await Note.create({ ...noteInput.parse(req.body), owner, book: book._id });
      res.status(201).json(noteJson(note));
    });

  router
    .route('/notes/:id')
    .get(async (req, res) => {
      res.json(noteJson(await findNote(req.params.id, currentUser(res)._id)));
    })
    .put(async (req, res) => {
      const note = await findNote(req.params.id, currentUser(res)._id);
      note.set(noteInput.parse(req.body));
      await note.save();
      res.json(noteJson(note));
    })
    .delete(async (req, res) => {
      const note = await findNote(req.params.id, currentUser(res)._id);
      await note.deleteOne();
      res.status(204).end();
    });

  return router;
}
