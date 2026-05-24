const express = require('express');
const { query } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Admin-only activity dashboard
router.get('/activity', requireAuth, requireRole('Admin'), async (req, res) => {
  try {
    const logs = await query(
      `SELECT l.id, l.user_id, u.username, l.activity, l.timestamp
       FROM logs l
       LEFT JOIN users u ON u.id = l.user_id
       ORDER BY l.timestamp DESC
       LIMIT 200`,
      []
    );

    res.render('admin/activity', {
      currentUser: req.session.user,
      logs,
    });
  } catch (err) {
    res.status(500).send('Failed to load activity');
  }
});

module.exports = router;

