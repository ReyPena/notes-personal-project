# Note Me

A note-taking app that keeps formatted text and code snippets on the same page.
You register, make notebooks, and fill them with notes. A note is a list of
blocks: rich text, or HTML, CSS or JavaScript with syntax highlighting in one of
three themes.

![The home page, with a sample note that mixes text and code](docs/home.png)

I built the first version in 2016 as my personal project at DevMountain, with
AngularJS and Express 4. This version is a rewrite with the same purpose.

## Run it

You need Node.js 22.22.3 or later in the 22 line, 24.15 or later in the 24 line,
or 26.

```sh
npm install
npm run dev
```

Open http://localhost:4200. This uses a temporary MongoDB that is downloaded on
the first run and forgets everything when it stops.

To keep your notes, use a real MongoDB:

```sh
docker compose up -d      # or use your own MongoDB
cp .env.example .env      # then fill in JWT_SECRET
npm run build
npm start
```

Open http://localhost:8080.

## Tests

```sh
npm test
```

This runs the API tests against a temporary MongoDB, including attempts to reach
another user's notes, and the front-end unit tests.

## Built with

- `client`: Angular 22, Tiptap for rich text, CodeMirror 6 for code
- `server`: Express 5, Mongoose 9, TypeScript that Node.js runs directly

Passwords are hashed with bcrypt. The session is a signed token in an HttpOnly
cookie. The server checks who owns every book and note, and sanitizes rich text
before storing it.
