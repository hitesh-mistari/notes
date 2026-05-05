const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  if (req.method === 'POST') console.log('Body:', JSON.stringify(req.body, null, 2));
  next();
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false // Disable SSL since the server refuses TLS
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS journal_entries (
      id          text PRIMARY KEY,
      title       text NOT NULL DEFAULT '',
      body        text NOT NULL DEFAULT '',
      attachments jsonb NOT NULL DEFAULT '[]',
      mood        text,
      user_id     text NOT NULL DEFAULT '',
      is_hidden   boolean NOT NULL DEFAULT false,
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
  `);
}

// Run init asynchronously
initDB().catch(console.error);

app.get('/api/entries', async (req, res) => {
  try {
    const userId = req.query.userId || 'default-user';
    
    const result = await pool.query(
      'SELECT * FROM journal_entries WHERE user_id = $1 ORDER BY updated_at DESC',
      [userId]
    );
    
    const entries = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      body: row.body,
      attachments: row.attachments,
      mood: row.mood,
      isHidden: row.is_hidden,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    
    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/entries', async (req, res) => {
  try {
    const { id, title, body: textBody, attachments, mood, isHidden = false, createdAt, updatedAt, userId = 'default-user' } = req.body;
    
    await pool.query(
      `INSERT INTO journal_entries (id, title, body, attachments, mood, user_id, is_hidden, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET 
         title = EXCLUDED.title,
         body = EXCLUDED.body,
         attachments = EXCLUDED.attachments,
         mood = EXCLUDED.mood,
         is_hidden = EXCLUDED.is_hidden,
         updated_at = EXCLUDED.updated_at`,
      [id, title, textBody, JSON.stringify(attachments), mood, userId, isHidden, createdAt, updatedAt]
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/entries', async (req, res) => {
  try {
    const { id, userId = 'default-user' } = req.query;
    if (!id) return res.status(400).json({ error: 'Missing id' });
    
    await pool.query(
      'DELETE FROM journal_entries WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
