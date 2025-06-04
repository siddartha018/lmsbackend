import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get teacher profile by userId
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const profile = await prisma.teacherProfile.findUnique({
      where: { id: req.params.id },
    });
    if (!profile) {
      return res.status(404).json({ error: 'Teacher profile not found' });
    }
    res.json(profile);
  } catch (error) {
    console.error('Error fetching teacher profile:', error);
    res.status(500).json({ error: 'Error fetching teacher profile' });
  }
});

// Upsert teacher profile
router.post('/', [
  body('id').isString().withMessage('User ID is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const data = req.body;
    const profile = await prisma.teacherProfile.upsert({
      where: { id: data.id },
      update: { ...data },
      create: { ...data },
    });
    res.json(profile);
  } catch (error) {
    console.error('Error upserting teacher profile:', error);
    res.status(500).json({ error: 'Error saving teacher profile' });
  }
});

export default router; 