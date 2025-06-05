import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get all hackathons
router.get('/', async (req: Request, res: Response) => {
  try {
    const hackathons = await prisma.hackathon.findMany({
      include: {
        teams: {
          include: {
            members: {
              include: {
                user: true,
              },
            },
          },
        },
        sponsors: true,
        judges: true,
      },
    });
    res.json(hackathons);
  } catch (error) {
    console.error('Error fetching hackathons:', error);
    res.status(500).json({ error: 'Error fetching hackathons' });
  }
});

// Get single hackathon
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const hackathon = await prisma.hackathon.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        teams: {
          include: {
            members: {
              include: {
                user: true,
              },
            },
          },
        },
        sponsors: true,
        judges: true,
      },
    });

    if (!hackathon) {
      return res.status(404).json({ error: 'Hackathon not found' });
    }

    res.json(hackathon);
  } catch (error) {
    console.error('Error fetching hackathon:', error);
    res.status(500).json({ error: 'Error fetching hackathon' });
  }
});

// Get all hackathons created by a specific teacher
router.get('/created-by/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const hackathons = await prisma.hackathon.findMany({
      where: { createdById: userId },
      include: {
        teams: {
          include: {
            members: {
              include: {
                user: true,
              },
            },
          },
        },
        sponsors: true,
        judges: true,
      },
    });
    res.json(hackathons);
  } catch (error) {
    console.error('Error fetching teacher hackathons:', error);
    res.status(500).json({ error: 'Error fetching teacher hackathons' });
  }
});

// Create hackathon
router.post('/', [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required'),
  body('prize').optional().isFloat({ min: 0 }).withMessage('Prize must be a positive number'),
  body('maxTeamSize').optional().isInt({ min: 1 }).withMessage('Maximum team size must be at least 1'),
  body('minTeamSize').optional().isInt({ min: 1 }).withMessage('Minimum team size must be at least 1'),
  body('status').optional().isIn(['upcoming', 'ongoing', 'completed']).withMessage('Invalid status'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, description, startDate, endDate, prize, maxTeamSize, minTeamSize, status } = req.body;

    const hackathon = await prisma.hackathon.create({
      data: {
        title,
        description,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        prize: prize ? parseFloat(prize) : null,
        maxTeamSize: maxTeamSize ? parseInt(maxTeamSize) : 4,
        minTeamSize: minTeamSize ? parseInt(minTeamSize) : 1,
        status: status || 'upcoming',
      },
      include: {
        teams: {
          include: {
            members: {
              include: {
                user: true,
              },
            },
          },
        },
        sponsors: true,
        judges: true,
      },
    });

    res.status(201).json(hackathon);
  } catch (error) {
    console.error('Error creating hackathon:', error);
    res.status(500).json({ error: 'Error creating hackathon' });
  }
});

// Update hackathon
router.put('/:id', [
  param('id').isInt().withMessage('Invalid hackathon ID'),
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required'),
  body('prize').optional().isFloat({ min: 0 }).withMessage('Prize must be a positive number'),
  body('maxTeamSize').optional().isInt({ min: 1 }).withMessage('Maximum team size must be at least 1'),
  body('minTeamSize').optional().isInt({ min: 1 }).withMessage('Minimum team size must be at least 1'),
  body('status').optional().isIn(['upcoming', 'ongoing', 'completed']).withMessage('Invalid status'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, description, startDate, endDate, prize, maxTeamSize, minTeamSize, status } = req.body;

    const hackathon = await prisma.hackathon.update({
      where: { id: parseInt(req.params.id) },
      data: {
        title,
        description,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        prize: prize ? parseFloat(prize) : null,
        maxTeamSize: maxTeamSize ? parseInt(maxTeamSize) : 4,
        minTeamSize: minTeamSize ? parseInt(minTeamSize) : 1,
        status: status || 'upcoming',
      },
      include: {
        teams: {
          include: {
            members: {
              include: {
                user: true,
              },
            },
          },
        },
        sponsors: true,
        judges: true,
      },
    });

    res.json(hackathon);
  } catch (error) {
    console.error('Error updating hackathon:', error);
    res.status(500).json({ error: 'Error updating hackathon' });
  }
});

// Delete hackathon
router.delete('/:id', [
  param('id').isInt().withMessage('Invalid hackathon ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    await prisma.hackathon.delete({
      where: { id: parseInt(req.params.id) },
    });

    res.json({ message: 'Hackathon deleted successfully' });
  } catch (error) {
    console.error('Error deleting hackathon:', error);
    res.status(500).json({ error: 'Error deleting hackathon' });
  }
});

export default router;