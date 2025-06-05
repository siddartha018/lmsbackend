import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get teacher profile by userId
router.get('/:id', async (req: Request, res: Response) => {
  try {
    let profile = await prisma.teacherProfile.findUnique({
      where: { id: req.params.id },
    });
    if (!profile) {
      // Auto-create blank profile if not found
      try {
        profile = await prisma.teacherProfile.create({
          data: { id: req.params.id },
        });
        console.log(`Auto-created blank teacher profile for user ${req.params.id}`);
      } catch (createErr) {
        console.error('Error auto-creating blank teacher profile:', createErr);
        return res.status(500).json({ error: 'Error auto-creating blank teacher profile', details: createErr instanceof Error ? createErr.message : createErr });
      }
    }
    res.json(profile);
  } catch (error) {
    console.error('Error fetching teacher profile:', error);
    res.status(500).json({ error: 'Error fetching teacher profile', details: error instanceof Error ? error.message : error });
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
    console.log('Incoming teacher profile data:', data); // Log incoming data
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
    const profile = await prisma.teacherProfile.upsert({
      where: { id: data.id },
      update: updateData,
      create: { id: data.id, ...updateData },
    });
    res.json(profile);
  } catch (error) {
    console.error('Error upserting teacher profile:', error);
    res.status(500).json({ error: 'Error saving teacher profile', details: error instanceof Error ? error.message : error });
  }
});

export default router; 