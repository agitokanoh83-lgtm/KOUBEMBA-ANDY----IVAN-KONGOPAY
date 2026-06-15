const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Historique
router.get('/history', auth, async (req, res) => {
  const userId = req.user.id;
  try {
    const result = await pool.query(
      `SELECT t.id, t.transaction_ref, t.amount, t.status, t.type, t.metadata, t.created_at,
          CASE WHEN t.sender_wallet_id = w.id THEN 'sent' ELSE 'received' END as direction
       FROM transactions t
       JOIN wallets w ON w.user_id = $1
       WHERE t.sender_wallet_id = w.id OR t.receiver_wallet_id = w.id
       ORDER BY t.created_at DESC
       LIMIT 50`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Transfert P2P
router.post('/transfer', auth, async (req, res) => {
  const { destinationPhone, amount } = req.body;
  if (!destinationPhone || !amount || amount <= 0) {
    return res.status(400).json({ error: 'Montant et destinataire invalides' });
  }
  const senderId = req.user.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const senderWallet = await client.query(
      `SELECT id, balance FROM wallets WHERE user_id = $1 FOR UPDATE`,
      [senderId]
    );
    if (senderWallet.rows.length === 0) throw new Error('Wallet expéditeur introuvable');
    const senderWalletId = senderWallet.rows[0].id;
    const currentBalance = parseFloat(senderWallet.rows[0].balance);
    if (currentBalance < amount) throw new Error('Solde insuffisant');
    const receiver = await client.query(
      `SELECT w.id FROM users u JOIN wallets w ON u.id = w.user_id WHERE u.phone = $1`,
      [destinationPhone]
    );
    if (receiver.rows.length === 0) throw new Error('Destinataire introuvable');
    const receiverWalletId = receiver.rows[0].id;
    await client.query(`UPDATE wallets SET balance = balance - $1 WHERE id = $2`, [amount, senderWalletId]);
    await client.query(`UPDATE wallets SET balance = balance + $1 WHERE id = $2`, [amount, receiverWalletId]);
    const ref = 'KGP_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    await client.query(
      `INSERT INTO transactions (transaction_ref, sender_wallet_id, receiver_wallet_id, amount, status, type, metadata)
       VALUES ($1, $2, $3, $4, 'success', 'p2p', $5)`,
      [ref, senderWalletId, receiverWalletId, amount, JSON.stringify({ note: `Transfert vers ${destinationPhone}` })]
    );
    await client.query('COMMIT');
    res.json({ success: true, message: 'Transfert effectué' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Paiement QR code
router.post('/qr-pay', auth, async (req, res) => {
  const { receiverWalletId, amount } = req.body;
  if (!receiverWalletId || !amount || amount <= 0) {
    return res.status(400).json({ error: 'Données invalides' });
  }
  const senderId = req.user.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const senderWallet = await client.query(
      `SELECT id, balance FROM wallets WHERE user_id = $1 FOR UPDATE`,
      [senderId]
    );
    if (senderWallet.rows.length === 0) throw new Error('Wallet introuvable');
    const senderWalletId = senderWallet.rows[0].id;
    const currentBalance = parseFloat(senderWallet.rows[0].balance);
    if (currentBalance < amount) throw new Error('Solde insuffisant');
    const receiver = await client.query(`SELECT id FROM wallets WHERE id = $1`, [receiverWalletId]);
    if (receiver.rows.length === 0) throw new Error('Commerçant introuvable');
    await client.query(`UPDATE wallets SET balance = balance - $1 WHERE id = $2`, [amount, senderWalletId]);
    await client.query(`UPDATE wallets SET balance = balance + $1 WHERE id = $2`, [amount, receiverWalletId]);
    const ref = 'QR_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    await client.query(
      `INSERT INTO transactions (transaction_ref, sender_wallet_id, receiver_wallet_id, amount, status, type, metadata)
       VALUES ($1, $2, $3, $4, 'success', 'qr_payment', $5)`,
      [ref, senderWalletId, receiverWalletId, amount, JSON.stringify({ qr: true })]
    );
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;