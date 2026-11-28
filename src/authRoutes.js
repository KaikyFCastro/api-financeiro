const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const router = express.Router();

// CADASTRO
router.post('/register', async (req, res) => {
  // Aqui ele aceita tanto 'name' quanto 'nome', e tanto 'password' quanto 'senha'
  const { name, email, password, nome, senha } = req.body;
  const nomeFinal = name || nome;
  const senhaFinal = password || senha;

  if (!nomeFinal || !email || !senhaFinal) {
    return res.status(400).json({ error: 'Preencha todos os campos' });
  }

  try {
    const hashedPassword = await bcrypt.hash(senhaFinal, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [nomeFinal, email, hashedPassword]
    );
    res.status(201).json({ id: result.insertId, name: nomeFinal, email });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'E-mail já cadastrado' });
    }
    console.error('ERRO NO REGISTER:', error);
    res.status(500).json({ error: 'Erro ao criar usuário' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  // Aqui também aceita 'senha' ou 'password'
  const { email, password, senha } = req.body;
  const senhaFinal = password || senha;

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    if (!user) {
      return res.status(400).json({ error: 'Usuário não encontrado' });
    }
    const isMatch = await bcrypt.compare(senhaFinal, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Senha incorreta' });
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('ERRO NO LOGIN:', error);
    res.status(500).json({ error: 'Erro no login' });
  }
});

module.exports = router;