const express = require('express');
const router = express.Router();
const ragController = require('../controllers/ragController');
const { verifyToken, isAdmin, isEmployee } = require('../middleware/auth');

// RAG and System settings endpoints protected by JWT
router.post('/search', verifyToken, isEmployee, ragController.search);
router.post('/ask', verifyToken, isEmployee, ragController.ask);
router.get('/history', verifyToken, isEmployee, ragController.getHistory);
router.get('/evaluation', verifyToken, isEmployee, ragController.getEvaluation);
router.post('/settings', verifyToken, isAdmin, ragController.updateSettings);

module.exports = router;
