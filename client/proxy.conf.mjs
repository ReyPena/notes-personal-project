// In development the API runs on its own port. Set API_PORT to change it from 8080.
export default {
  '/api': { target: `http://localhost:${process.env.API_PORT ?? 8080}` },
};
