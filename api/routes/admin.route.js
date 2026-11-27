import express from 'express';
import { verifyToken } from '../middleware/verifyToken.js';
import { requireRole } from '../middleware/requireRole.js';
import {
    getPendingAgents,
    approveAgent,
    rejectAgent,
    getAllUsers,
    updateUserRole,
    deleteUser,
    getPendingProperties,
    verifyProperty,
    rejectProperty,
    updateUserStatus,
} from '../controllers/admin.controller.js';

const router = express.Router();

// All admin routes require authentication AND ADMIN role
router.use(verifyToken, requireRole(['ADMIN']));

// Agent verification routes
router.get('/agents/pending', getPendingAgents);
router.put('/agents/:id/approve', approveAgent);
router.put('/agents/:id/reject', rejectAgent);

// Property verification routes
router.get('/properties/pending', getPendingProperties);
router.put('/properties/:id/verify', verifyProperty);
router.delete('/properties/:id/reject', rejectProperty);

// User management routes
router.get('/users', getAllUsers);
router.put('/users/:id/role', updateUserRole);
router.put('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);

export default router;
