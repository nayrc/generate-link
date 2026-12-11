const express = require('express');
const path = require('path');
const { resolveRedirects } = require('./resolve-link');

const app = express();
const PORT = process.env.PORT || 3000;

// the app used to live at /flyover.html: keep old bookmarks working
app.get('/flyover.html', (req, res) => res.redirect(301, '/'));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));   // /planner -> planner.html

// Public settings for the planner page. The anon key is meant for browsers; the rules in
// supabase/schema.sql decide who may read or write. Never put the service_role key here.
app.get('/api/config', (req, res) => {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = process.env;
  res.json(url && key ? { supabaseUrl: url, supabaseAnonKey: key } : {});
});

// GET /api/resolve?url=... — expand a Google Maps short link (see resolve-link.js for the safety rules)
app.get('/api/resolve', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    res.json({ url: await resolveRedirects(String(req.query.url || '')) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Link tidak bisa dibuka.' });
  }
});

// on Vercel the app is imported, not run directly
if (require.main === module)
  app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
module.exports = app;
