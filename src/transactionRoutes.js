const express = require('express');
const pool = require('./db');
const authMiddleware = require('./auth');

const router = express.Router();

// Usa o middleware em todas as rotas daqui
router.use(authMiddleware);

// LISTAR TODAS
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar transações' });
  }
});

// CRIAR NOVA
router.post('/', async (req, res) => {
  const { type, description, amount, category, date } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO transactions (user_id, type, description, amount, category, date) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, type, description, amount, category, date]
    );
    res.status(201).json({ id: result.insertId, message: 'Transação criada!' });
 } catch (error) {
  console.log("ERRO REAL:", error);
  res.status(500).json({ error: error.message });
}
});

// DELETAR
router.delete('/:id', async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM transactions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Transação deletada!' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar transação' });
  }
});

// RESUMO - TOTAL DE ENTRADAS E SAÍDAS
// GET /transactions/resumo - tem que ficar ANTES do /:id
router.get('/resumo', async (req, res) => {
  try {
    const userId = req.user?.id;
    let rows;
    if (userId) {
      [rows] = await pool.query(
        `SELECT 
          SUM(CASE WHEN LOWER(type) IN ('entrada','receita','income') THEN amount ELSE 0 END) as entradas,
          SUM(CASE WHEN LOWER(type) IN ('saida','saída','despesa','expense') THEN amount ELSE 0 END) as saidas
         FROM transactions WHERE user_id = ?`,
        [userId]
      );
    } else {
      [rows] = await pool.query(
        `SELECT 
          SUM(CASE WHEN LOWER(type) IN ('entrada','receita','income') THEN amount ELSE 0 END) as entradas,
          SUM(CASE WHEN LOWER(type) IN ('saida','saída','despesa','expense') THEN amount ELSE 0 END) as saidas
         FROM transactions`
      );
    }

    const r = rows[0] || {};
    res.json({
      entradas: Number(r.entradas || 0),
      saidas: Number(r.saidas || 0),
      saldo: Number(r.entradas || 0) - Number(r.saidas || 0)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar resumo' });
  }
});
router.get('/summary', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        SUM(CASE WHEN type = 'entrada' THEN amount ELSE 0 END) as totalEntradas,
        SUM(CASE WHEN type = 'saida' THEN amount ELSE 0 END) as totalSaidas
       FROM transactions WHERE user_id = ?`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar resumo' });
  }
});

module.exports = router;