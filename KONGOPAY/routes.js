const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const router = express.Router();

// Inscription
router.post('/register', async (req, res) => {
  const { fullname, phone, identity, pin } = req.body;
  if (!fullname || !phone || !identity || !pin) {
    return res.status(400).json({ error: 'Tous les champs sont requis' });
  }
  if (pin.length < 4) {
    return res.status(400).json({ error: 'Le PIN doit avoir au moins 4 chiffres' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Ce numéro est déjà enregistré' });
    }
    const hashedPin = await bcrypt.hash(pin, 10);
    const insertUser = await client.query(
      `INSERT INTO users (phone, identity_number, full_name, role, pin_hash)
       VALUES ($1, $2, $3, 'standard', $4) RETURNING id`,
      [phone, identity, fullname, hashedPin]
    );
    const userId = insertUser.rows[0].id;
    await client.query(
      `INSERT INTO wallets (user_id, balance, daily_limit) VALUES ($1, 0, 500000)`,
      [userId]
    );
    await client.query('COMMIT');
    res.status(201).json({ message: 'Wallet créé avec succès', userId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  } finally {
    client.release();
  }
});

// Connexion
router.post('/login', async (req, res) => {
  const { phone, pin } = req.body;
  if (!phone || !pin) {
    return res.status(400).json({ error: 'Téléphone et PIN requis' });
  }
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT u.id, u.pin_hash, u.role, w.id as wallet_id
       FROM users u
       JOIN wallets w ON u.id = w.user_id
       WHERE u.phone = $1`,
      [phone]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }
    const user = result.rows[0];
    const match = await bcrypt.compare(pin, user.pin_hash);
    if (!match) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }
    const token = jwt.sign(
      { id: user.id, phone, role: user.role, walletId: user.wallet_id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token, userId: user.id, walletId: user.wallet_id, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  } finally {
    client.release();
  }
});

module.exports = router;