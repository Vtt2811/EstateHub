import prisma from '../lib/prisma.js';

/** GET /api/admin/agents/pending — list agents awaiting review */
export const getPendingAgents = async (req, res) => {
    try {
        const agents = await prisma.user.findMany({
            where: { role: 'AGENT', agentStatus: 'PENDING' },
            select: {
                id: true,
                username: true,
                email: true,
                licenseDocument: true,
                createdAt: true,
                agentStatus: true,
            },
            orderBy: { createdAt: 'asc' },
        });
        res.status(200).json(agents);
    } catch (err) {
        console.error('getPendingAgents error:', err);
        res.status(500).json({ message: 'Failed to fetch pending agents' });
    }
};

/** PUT /api/admin/agents/:id/approve */
export const approveAgent = async (req, res) => {
    const { id } = req.params;
    try {
        const user = await prisma.user.update({
            where: { id },
            data: { agentStatus: 'APPROVED', rejectionReason: null },
            select: { id: true, username: true, agentStatus: true },
        });
        res.status(200).json({ message: 'Agent approved successfully', user });
    } catch (err) {
        console.error('approveAgent error:', err);
        res.status(500).json({ message: 'Failed to approve agent' });
    }
};

/** PUT /api/admin/agents/:id/reject */
export const rejectAgent = async (req, res) => {
    const { id } = req.params;
    const { rejectionReason } = req.body;
    try {
        const user = await prisma.user.update({
            where: { id },
            data: {
                agentStatus: 'REJECTED',
                rejectionReason: rejectionReason || null,
            },
            select: { id: true, username: true, agentStatus: true, rejectionReason: true },
        });
        res.status(200).json({ message: 'Agent rejected', user });
    } catch (err) {
        console.error('rejectAgent error:', err);
        res.status(500).json({ message: 'Failed to reject agent' });
    }
};

/** GET /api/admin/properties/pending — list properties awaiting legal document verification */
export const getPendingProperties = async (req, res) => {
    try {
        const properties = await prisma.post.findMany({
            where: { verificationStatus: 'PENDING' },
            include: {
                postDetail: true,
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        role: true,
                        warningCount: true,
                        warningMessage: true,
                        isSuspended: true,
                    },
                },
            },
            orderBy: { createdAt: 'asc' },
        });
        res.status(200).json(properties);
    } catch (err) {
        console.error('getPendingProperties error:', err);
        res.status(500).json({ message: 'Failed to fetch pending properties' });
    }
};

/** PUT /api/admin/properties/:id/verify — approve and list property */
export const verifyProperty = async (req, res) => {
    const { id } = req.params;
    try {
        const post = await prisma.post.update({
            where: { id },
            data: {
                verificationStatus: 'VERIFIED',
                rejectionReason: null,
            },
            include: {
                user: {
                    select: { id: true, username: true, email: true },
                },
            },
        });
        res.status(200).json({ message: 'Property verified successfully and listed publicly!', post });
    } catch (err) {
        console.error('verifyProperty error:', err);
        res.status(500).json({ message: 'Failed to verify property' });
    }
};

/** DELETE /api/admin/properties/:id/reject — reject, delete property from all records, and warn or suspend seller */
export const rejectProperty = async (req, res) => {
    const { id } = req.params;
    const { rejectionReason } = req.body || {};

    try {
        // Find property with owner and details
        const post = await prisma.post.findUnique({
            where: { id },
            include: {
                user: true,
                postDetail: true,
            },
        });

        if (!post) {
            return res.status(404).json({ message: 'Property not found' });
        }

        const seller = post.user;

        // 1. Delete property from all records
        await prisma.savedPost.deleteMany({
            where: { postId: id },
        });

        if (post.postDetail) {
            await prisma.postDetail.delete({
                where: { postId: id },
            });
        }

        await prisma.post.delete({
            where: { id },
        });

        // 2. Issue warning or permanent suspension to seller
        const newWarningCount = (seller.warningCount || 0) + 1;
        let warningMessage = '';
        let isSuspended = false;

        if (newWarningCount === 1) {
            warningMessage = 'if this happens again then your account will be suspened permently';
            isSuspended = false;
        } else {
            warningMessage = 'Your account has been suspended permanently due to repeated submission of invalid property legal documents.';
            isSuspended = true;
        }

        const updatedSeller = await prisma.user.update({
            where: { id: seller.id },
            data: {
                warningCount: newWarningCount,
                warningMessage,
                isSuspended,
            },
            select: {
                id: true,
                username: true,
                email: true,
                warningCount: true,
                warningMessage: true,
                isSuspended: true,
            },
        });

        const actionText = isSuspended
            ? `Property deleted from all records. Seller "${seller.username}" has reached 2 warnings and their account has been permanently suspended.`
            : `Property deleted from all records. 1st warning issued to seller "${seller.username}": "${warningMessage}".`;

        res.status(200).json({
            message: actionText,
            deletedPropertyTitle: post.title,
            seller: updatedSeller,
            reason: rejectionReason || 'Legal documents missing or invalid',
        });
    } catch (err) {
        console.error('rejectProperty error:', err);
        res.status(500).json({ message: 'Failed to reject and delete property' });
    }
};

/** PUT /api/admin/users/:id/status — admin can reset warnings or toggle suspension */
export const updateUserStatus = async (req, res) => {
    const { id } = req.params;
    const { warningCount, isSuspended } = req.body;

    try {
        const updateData = {};
        if (warningCount !== undefined) {
            updateData.warningCount = parseInt(warningCount);
            if (parseInt(warningCount) === 0) {
                updateData.warningMessage = null;
            }
        }
        if (isSuspended !== undefined) {
            updateData.isSuspended = Boolean(isSuspended);
        }

        const user = await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                username: true,
                warningCount: true,
                warningMessage: true,
                isSuspended: true,
            },
        });

        res.status(200).json({ message: 'User status updated successfully', user });
    } catch (err) {
        console.error('updateUserStatus error:', err);
        res.status(500).json({ message: 'Failed to update user status' });
    }
};

/** GET /api/admin/users — list all users */
export const getAllUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                username: true,
                email: true,
                role: true,
                agentStatus: true,
                warningCount: true,
                warningMessage: true,
                isSuspended: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        res.status(200).json(users);
    } catch (err) {
        console.error('getAllUsers error:', err);
        res.status(500).json({ message: 'Failed to fetch users' });
    }
};

/** PUT /api/admin/users/:id/role — change a user's role */
export const updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    const validRoles = ['BUYER', 'SELLER', 'AGENT', 'ADMIN'];
    if (!validRoles.includes(role)) {
        return res.status(400).json({ message: `Invalid role: ${role}` });
    }

    try {
        const updateData = { role };
        // If changing to AGENT from non-agent, set status to PENDING unless already set
        if (role === 'AGENT') {
            updateData.agentStatus = 'PENDING';
        } else {
            // Clear agent-specific fields for non-agent roles
            updateData.agentStatus = null;
        }

        const user = await prisma.user.update({
            where: { id },
            data: updateData,
            select: { id: true, username: true, role: true, agentStatus: true },
        });
        res.status(200).json({ message: 'Role updated successfully', user });
    } catch (err) {
        console.error('updateUserRole error:', err);
        res.status(500).json({ message: 'Failed to update role' });
    }
};

/** DELETE /api/admin/users/:id — permanently delete a user and all related data */
export const deleteUser = async (req, res) => {
    const { id } = req.params;
    const adminId = req.userId;

    // Prevent an admin from deleting their own account
    if (id === adminId) {
        return res.status(400).json({ message: 'You cannot delete your own account.' });
    }

    try {
        // ── 1. Confirm the target user exists ──────────────────────────────────
        const targetUser = await prisma.user.findUnique({ where: { id } });
        if (!targetUser) {
            return res.status(404).json({ message: 'User not found.' });
        }

        // ── 2. Delete SavedPost rows where this user is the saver ──────────────
        await prisma.savedPost.deleteMany({ where: { userId: id } });

        // ── 3. Clean up posts owned by this user ───────────────────────────────
        const userPosts = await prisma.post.findMany({
            where: { userId: id },
            include: { postDetail: true },
        });

        for (const post of userPosts) {
            // 3a. Remove any saved-post entries pointing to this post
            await prisma.savedPost.deleteMany({ where: { postId: post.id } });

            // 3b. Delete the PostDetail if one exists
            if (post.postDetail) {
                await prisma.postDetail.delete({ where: { postId: post.id } });
            }

            // 3c. Delete the post itself
            await prisma.post.delete({ where: { id: post.id } });
        }

        // ── 4. Clean up chats this user participated in ────────────────────────
        const chats = await prisma.chat.findMany({
            where: { userIDs: { hasSome: [id] } },
        });

        for (const chat of chats) {
            // Delete all messages sent by the deleted user in this chat
            await prisma.message.deleteMany({
                where: { chatId: chat.id, userId: id },
            });

            // Compute remaining valid participants (excluding the deleted user)
            const remainingIDs = chat.userIDs.filter((uid) => uid !== id);

            if (remainingIDs.length === 0) {
                // No participants left — delete all remaining messages then the chat
                await prisma.message.deleteMany({ where: { chatId: chat.id } });
                await prisma.chat.delete({ where: { id: chat.id } });
            } else {
                // Remove the deleted user from the chat's participant list
                await prisma.chat.update({
                    where: { id: chat.id },
                    data: {
                        userIDs: { set: remainingIDs },
                        seenBy: {
                            set: chat.seenBy.filter((uid) => uid !== id),
                        },
                    },
                });
            }
        }

        // ── 5. Delete the user record itself ───────────────────────────────────
        await prisma.user.delete({ where: { id } });

        res.status(200).json({
            message: `User "${targetUser.username}" and all related data deleted successfully.`,
        });
    } catch (err) {
        console.error('deleteUser error:', err);
        res.status(500).json({ message: 'Failed to delete user.' });
    }
};
