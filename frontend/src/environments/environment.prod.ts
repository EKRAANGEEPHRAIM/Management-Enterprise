export const environment = {
  production: true,
  // Appel direct de l'API Render (et non via un relais Vercel) : les réponses de
  // l'assistant IA arrivent en flux continu. FRONTEND_URL côté API autorise ce site (CORS).
  apiUrl: 'https://kora-api-1wyv.onrender.com/api',
};
