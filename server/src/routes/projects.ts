import { Router, Request, Response } from 'express';
import prisma from '../utils/prisma.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// All project routes require authentication
router.use(authMiddleware);

// ==================== CREATE PROJECT ====================
router.post('/', async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, initial_prompt } = req.body;

        if (!name || !initial_prompt) {
            res.status(400).json({ error: 'Name and initial prompt are required' });
            return;
        }

        const project = await prisma.websiteProject.create({
            data: {
                name,
                initial_prompt,
                userId: req.userId!,
            },
            include: {
                conversation: true,
                versions: true,
                user: {
                    select: { id: true, name: true, email: true },
                },
            },
        });

        // Increment total creation count
        await prisma.user.update({
            where: { id: req.userId },
            data: { totalCreation: { increment: 1 } },
        });

        res.status(201).json({ project });
    } catch (error) {
        console.error('Create project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==================== GET ALL PROJECTS (for current user) ====================
router.get('/', async (req: Request, res: Response): Promise<void> => {
    try {
        const projects = await prisma.websiteProject.findMany({
            where: { userId: req.userId },
            include: {
                user: {
                    select: { id: true, name: true, email: true },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });

        res.json({ projects });
    } catch (error) {
        console.error('Get projects error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==================== GET SINGLE PROJECT ====================
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
    try {
        const project = await prisma.websiteProject.findUnique({
            where: { id: req.params.id },
            include: {
                conversation: {
                    orderBy: { timestamp: 'asc' },
                },
                versions: {
                    orderBy: { timestamp: 'asc' },
                },
                user: {
                    select: { id: true, name: true, email: true },
                },
            },
        });

        if (!project) {
            res.status(404).json({ error: 'Project not found' });
            return;
        }

        // Verify ownership
        if (project.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized to view this project' });
            return;
        }

        res.json({ project });
    } catch (error) {
        console.error('Get project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==================== UPDATE PROJECT (save code) ====================
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
    try {
        const { current_code, current_version_index } = req.body;

        // Verify ownership
        const existing = await prisma.websiteProject.findUnique({
            where: { id: req.params.id },
        });

        if (!existing || existing.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        const project = await prisma.websiteProject.update({
            where: { id: req.params.id },
            data: {
                ...(current_code !== undefined && { current_code }),
                ...(current_version_index !== undefined && { current_version_index }),
            },
            include: {
                conversation: { orderBy: { timestamp: 'asc' } },
                versions: { orderBy: { timestamp: 'asc' } },
                user: { select: { id: true, name: true, email: true } },
            },
        });

        res.json({ project });
    } catch (error) {
        console.error('Update project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==================== DELETE PROJECT ====================
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
    try {
        // Verify ownership
        const existing = await prisma.websiteProject.findUnique({
            where: { id: req.params.id },
        });

        if (!existing || existing.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        await prisma.websiteProject.delete({
            where: { id: req.params.id },
        });

        res.json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error('Delete project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==================== TOGGLE PUBLISH ====================
router.put('/:id/publish', async (req: Request, res: Response): Promise<void> => {
    try {
        // Verify ownership
        const existing = await prisma.websiteProject.findUnique({
            where: { id: req.params.id },
        });

        if (!existing || existing.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        const project = await prisma.websiteProject.update({
            where: { id: req.params.id },
            data: {
                isPublished: !existing.isPublished,
            },
        });

        res.json({ project });
    } catch (error) {
        console.error('Toggle publish error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
