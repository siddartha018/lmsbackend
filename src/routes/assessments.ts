import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get all assessments
router.get('/', async (req: Request, res: Response) => {
  try {
    const assessments = await prisma.assessment.findMany({
      include: {
        questions: {
          include: {
            options: true,
          },
        },
      },
    });
    res.json(assessments);
  } catch (error) {
    console.error('Error fetching assessments:', error);
    res.status(500).json({ error: 'Error fetching assessments' });
  }
});

// Get single assessment
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const assessment = await prisma.assessment.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        questions: {
          include: {
            options: true,
          },
        },
      },
    });

    if (!assessment) {
      return res.status(404).json({ error: 'Assessment not found' });
    }

    res.json(assessment);
  } catch (error) {
    console.error('Error fetching assessment:', error);
    res.status(500).json({ error: 'Error fetching assessment' });
  }
});

// Create assessment
router.post('/', [
  body('title').notEmpty().withMessage('Title is required'),
  body('questions').isArray().withMessage('Questions must be an array'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, questions } = req.body;

    const assessment = await prisma.assessment.create({
      data: {
        title,
        questions: {
          create: questions.map((q: any) => ({
            text: q.text,
            type: q.type,
            options: {
              create: q.options.map((opt: any) => ({
                text: opt.text,
                isCorrect: opt.isCorrect,
              })),
            },
          })),
        },
      },
      include: {
        questions: {
          include: {
            options: true,
          },
        },
      },
    });

    res.status(201).json(assessment);
  } catch (error) {
    console.error('Error creating assessment:', error);
    res.status(500).json({ error: 'Error creating assessment' });
  }
});

// Update assessment
router.put('/:id', [
  param('id').isInt().withMessage('Invalid assessment ID'),
  body('title').notEmpty().withMessage('Title is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title } = req.body;

    const assessment = await prisma.assessment.update({
      where: { id: parseInt(req.params.id) },
      data: { title },
      include: {
        questions: {
          include: {
            options: true,
          },
        },
      },
    });

    res.json(assessment);
  } catch (error) {
    console.error('Error updating assessment:', error);
    res.status(500).json({ error: 'Error updating assessment' });
  }
});

// Delete assessment
router.delete('/:id', [
  param('id').isInt().withMessage('Invalid assessment ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    await prisma.assessment.delete({
      where: { id: parseInt(req.params.id) },
    });

    res.json({ message: 'Assessment deleted successfully' });
  } catch (error) {
    console.error('Error deleting assessment:', error);
    res.status(500).json({ error: 'Error deleting assessment' });
  }
});

export default router;