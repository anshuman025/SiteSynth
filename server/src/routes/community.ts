import { Router, Request, Response } from 'express';
import prisma from '../utils/prisma.js';

const router = Router();

// ==================== GET ALL PUBLISHED PROJECTS ====================
router.get('/', async (_req: Request, res: Response): Promise<void> => {
    try {
        const projects = await prisma.websiteProject.findMany({
            where: { isPublished: true },
            include: {
                user: {
                    select: { id: true, name: true, email: true },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });

        res.json({ projects });
    } catch (error) {
        console.error('Get community projects error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==================== GET SINGLE PUBLISHED PROJECT ====================
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
    try {
        const project = await prisma.websiteProject.findUnique({
            where: {
                id: req.params.id,
                isPublished: true,
            },
            include: {
                user: {
                    select: { id: true, name: true, email: true },
                },
                versions: {
                    orderBy: { timestamp: 'asc' },
                },
            },
        });

        if (!project) {
            res.status(404).json({ error: 'Project not found' });
            return;
        }

        res.json({ project });
    } catch (error) {
        console.error('Get community project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
