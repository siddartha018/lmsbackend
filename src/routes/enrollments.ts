import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get all enrollments, or by userId if provided
router.get('/', async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;
    const where: any = {};
    if (userId) {
      where.userId = userId;
    }
    const enrollments = await prisma.enrollment.findMany({
      where,
      include: {
        course: true,
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });
    res.json(enrollments);
  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({ error: 'Error fetching enrollments' });
  }
});

// Get single enrollment
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        course: true,
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }

    res.json(enrollment);
  } catch (error) {
    console.error('Error fetching enrollment:', error);
    res.status(500).json({ error: 'Error fetching enrollment' });
  }
});

// Create enrollment
router.post('/', [
  body('userId').isString().withMessage('Valid user ID is required'),
  body('courseId').isInt().withMessage('Valid course ID is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { userId, courseId } = req.body;

    // Check if user is already enrolled
    const existingEnrollment = await prisma.enrollment.findFirst({
      where: {
        userId: userId,
        courseId: parseInt(courseId),
      },
    });

    if (existingEnrollment) {
      return res.status(400).json({ error: 'User is already enrolled in this course' });
    }

    const enrollment = await prisma.enrollment.create({
      data: {
        userId: userId,
        courseId: parseInt(courseId),
      },
      include: {
        course: true,
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    res.status(201).json(enrollment);
  } catch (error) {
    console.error('Error creating enrollment:', error);
    res.status(500).json({ error: 'Error creating enrollment' });
  }
});

// Delete enrollment
router.delete('/:id', [
  param('id').isInt().withMessage('Invalid enrollment ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    await prisma.enrollment.delete({
      where: { id: parseInt(req.params.id) },
    });

    res.json({ message: 'Enrollment deleted successfully' });
  } catch (error) {
    console.error('Error deleting enrollment:', error);
    res.status(500).json({ error: 'Error deleting enrollment' });
  }
});

// Get all enrollments for courses created by a specific teacher
router.get('/by-teacher/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    // Find all courses created by this teacher
    const courses = await prisma.course.findMany({
      where: { createdById: userId },
      select: { id: true },
    });
    const courseIds = courses.map((c: { id: number }) => c.id);
    // Find all enrollments for these courses
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId: { in: courseIds } },
      include: {
        course: true,
        user: {
          select: { id: true, email: true, role: true },
        },
      },
    });
    res.json(enrollments);
  } catch (error) {
    console.error('Error fetching enrollments for teacher:', error);
    res.status(500).json({ error: 'Error fetching enrollments for teacher' });
  }
});

export default router;