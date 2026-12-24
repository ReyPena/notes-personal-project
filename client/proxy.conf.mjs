// In development the API runs on its own port. Set PORT if it is not 8080.
export default {
  '/api': { target: `http://localhost:${process.env.PORT ?? 8080}` },
};
