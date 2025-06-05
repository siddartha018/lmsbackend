import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get all courses
router.get('/', async (req: Request, res: Response) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        subtopics: {
          include: {
            subSubtopics: true,
          },
        },
        enrollments: true,
      },
    });
    res.json(courses);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Error fetching courses' });
  }
});

// Get single course
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        subtopics: {
          include: {
            subSubtopics: true,
          },
        },
        enrollments: true,
        createdBy: {
          select: { email: true, id: true }
        },
      },
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json(course);
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Error fetching course' });
  }
});

// Create course
router.post('/', [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').optional(),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('isPremium').optional().isBoolean().withMessage('isPremium must be a boolean'),
  body('createdById').isString().withMessage('Invalid createdById'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, description, price, isPremium, createdById, subtopics } = req.body;

    const course = await prisma.course.create({
      data: {
        title,
        description,
        price: price ? parseFloat(price) : null,
        isPremium: isPremium || false,
        createdById,
        subtopics: {
          create: Array.isArray(subtopics)
            ? subtopics.map((sub: any) => ({
                name: sub.name,
                info: sub.info,
                subSubtopics: {
                  create: Array.isArray(sub.subSubtopics)
                    ? sub.subSubtopics.map((ss: any) => ({
                        name: ss.name,
                        info: ss.info,
                      }))
                    : [],
                },
              }))
            : [],
        },
      },
      include: {
        subtopics: {
          include: {
            subSubtopics: true,
          },
        },
        enrollments: true,
      },
    });

    res.status(201).json(course);
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ error: 'Error creating course' });
  }
});

// Update course
router.put('/:id', [
  param('id').isInt().withMessage('Invalid course ID'),
  body('title').notEmpty().withMessage('Title is required'),
  body('description').optional(),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('isPremium').optional().isBoolean().withMessage('isPremium must be a boolean'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, description, price, isPremium } = req.body;

    const course = await prisma.course.update({
      where: { id: parseInt(req.params.id) },
      data: {
        title,
        description,
        price: price ? parseFloat(price) : null,
        isPremium: isPremium || false,
      },
      include: {
        subtopics: {
          include: {
            subSubtopics: true,
          },
        },
        enrollments: true,
      },
    });

    res.json(course);
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ error: 'Error updating course' });
  }
});

// Delete course
router.delete('/:id', [
  param('id').isInt().withMessage('Invalid course ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    await prisma.course.delete({
      where: { id: parseInt(req.params.id) },
    });

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ error: 'Error deleting course' });
  }
});

// Get all courses created by a specific teacher
router.get('/created-by/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const courses = await prisma.course.findMany({
      where: { createdById: userId },
      include: {
        subtopics: {
          include: {
            subSubtopics: true,
          },
        },
        enrollments: true,
      },
    });
    res.json(courses);
  } catch (error) {
    console.error('Error fetching teacher courses:', error);
    res.status(500).json({ error: 'Error fetching teacher courses' });
  }
});

// Get summary for a teacher: courses, enrollments, unique users
router.get('/created-by/:userId/summary', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    // Get all courses created by this teacher
    const courses = await prisma.course.findMany({
      where: { createdById: userId },
      include: {
        subtopics: { include: { subSubtopics: true } },
      },
    });
    const courseIds = courses.map((c: { id: number }) => c.id);
    // Get all enrollments for these courses
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId: { in: courseIds } },
      include: {
        user: { select: { id: true, email: true } },
        course: true,
      },
    });
    // Get unique users from enrollments
    const userMap: Record<string, { id: string; email: string }> = {};
    enrollments.forEach((enr: any) => {
      if (enr.user) userMap[enr.user.id] = enr.user;
    });
    const users = Object.values(userMap);
    res.json({ courses, enrollments, users });
  } catch (error) {
    console.error('Error fetching teacher summary:', error);
    res.status(500).json({ error: 'Error fetching teacher summary' });
  }
});

// Get all enrollments for a specific course
router.get('/:id/enrollments', async (req: Request, res: Response) => {
  try {
    const courseId = parseInt(req.params.id);
    if (isNaN(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId },
      include: {
        user: { select: { id: true, email: true, role: true } },
      },
    });
    res.json(enrollments);
  } catch (error) {
    console.error('Error fetching enrollments for course:', error);
    res.status(500).json({ error: 'Error fetching enrollments for course' });
  }
});

export default router;