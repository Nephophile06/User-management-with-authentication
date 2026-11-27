const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { pool } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Too many password change attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, email, status, last_login, registration_time
      FROM users 
      ORDER BY last_login DESC NULLS LAST, registration_time ASC
    `);

    res.json({
      users: result.rows,
      message: 'Users retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.patch('/block', authenticateToken, async (req, res) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    const placeholders = userIds.map((_, index) => `$${index + 2}`).join(',');
    const result = await pool.query(
      `UPDATE users SET status = $1 WHERE id IN (${placeholders}) RETURNING id, name, email, status`,
      ['blocked', ...userIds]
    );

    res.json({
      message: `${result.rows.length} user(s) blocked successfully`,
      blockedUsers: result.rows
    });

  } catch (error) {
    console.error('Error blocking users:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.patch('/unblock', authenticateToken, async (req, res) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    const placeholders = userIds.map((_, index) => `$${index + 2}`).join(',');
    const result = await pool.query(
      `UPDATE users SET status = $1 WHERE id IN (${placeholders}) RETURNING id, name, email, status`,
      ['active', ...userIds]
    );

    res.json({
      message: `${result.rows.length} user(s) unblocked successfully`,
      unblockedUsers: result.rows
    });

  } catch (error) {
    console.error('Error unblocking users:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.delete('/delete', authenticateToken, async (req, res) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    const placeholders = userIds.map((_, index) => `$${index + 1}`).join(',');
    const usersToDelete = await pool.query(
      `SELECT id, name, email FROM users WHERE id IN (${placeholders})`,
      [...userIds]
    );

    await pool.query(
      `DELETE FROM users WHERE id IN (${placeholders})`,
      [...userIds]
    );

    res.json({
      message: `${usersToDelete.rows.length} user(s) deleted successfully`,
      deletedUsers: usersToDelete.rows
    });

  } catch (error) {
    console.error('Error deleting users:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.patch('/profile', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    if (name.trim() === req.user.name) {
      return res.status(400).json({ message: 'No changes detected. Name is identical to current name.' });
    }

    const result = await pool.query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name, email, status',
      [name.trim(), req.user.id]
    );

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.patch('/change-password', authenticateToken, passwordChangeLimiter, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password cannot be the same as your current password' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const userRes = await pool.query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, userRes.rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Incorrect current password' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, req.user.id]);

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router; 