const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

router.get('/me', auth, async (req, res) => {
  const userId = req.user.id;
  try {
    const result = await pool.query(
      `SELECT u.full_name as fullname, w.balance, w.id as wallet_id, w.daily_limit
       FROM users u
       JOIN wallets w ON u.id = w.user_id
       WHERE u.id = $1`,
      [userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;