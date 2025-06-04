import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get student profile by userId
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { id: req.params.id },
    });
    if (!profile) {
      return res.status(404).json({ error: 'Student profile not found' });
    }
    res.json(profile);
  } catch (error) {
    console.error('Error fetching student profile:', error);
    res.status(500).json({ error: 'Error fetching student profile' });
  }
});

// Upsert student profile
router.post('/', [
  body('id').isString().withMessage('User ID is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const data = req.body;
    // Only include fields that are present in the request
    const updateData: any = {};
    for (const key in data) {
      if (data[key] !== undefined) {
        // Convert empty strings to null for optional fields
        if (typeof data[key] === 'string' && data[key].trim() === '') {
          updateData[key] = null;
        } else if (key === 'dob' && data[key]) {
          updateData[key] = new Date(data[key]);
        } else {
          updateData[key] = data[key];
        }
      }
    }
    const profile = await prisma.studentProfile.upsert({
      where: { id: data.id },
      update: updateData,
      create: { id: data.id, ...updateData },
    });
    res.json(profile);
  } catch (error) {
    console.error('Error upserting student profile:', error);
    res.status(500).json({ error: 'Error saving student profile' });
  }
});

export default router; 