import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';

const router = express.Router();

// Get all users
router.get('/', async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Error fetching users' });
  }
});

// Get single user
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Error fetching user' });
  }
});

// Create user
router.post('/', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['student', 'instructor', 'admin']).withMessage('Invalid role'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { id, email, password, role } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        id, // must be provided for UUID PK
        email,
        password: hashedPassword,
        role: role.toLowerCase(),
        isVerified: false,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Error creating user' });
  }
});

// Update user
router.put('/:id', [
  param('id').isString().withMessage('Invalid user ID'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('role').isIn(['student', 'instructor', 'admin']).withMessage('Invalid role'),
  body('isVerified').isBoolean().withMessage('isVerified must be a boolean'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, role, isVerified } = req.body;

    // Check if email is already taken by another user
    const existingUser = await prisma.user.findFirst({
      where: {
        email,
        NOT: {
          id: req.params.id,
        },
      },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Email is already taken' });
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        email,
        role: role.toLowerCase(),
        isVerified,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Error updating user' });
  }
});

// Delete user
router.delete('/:id', [
  param('id').isString().withMessage('Invalid user ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    await prisma.user.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Error deleting user' });
  }
});

// Get user role by UUID (Supabase Auth ID)
router.get('/role/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  console.log('Fetching role for user ID:', id);
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { role: true },
    });
    if (!user) {
      console.log('User not found for ID:', id);
      return res.status(404).json({ error: 'User not found' });
    }
    console.log('Found role:', user.role, 'for user ID:', id);
    return res.json({ role: user.role });
    
  } catch (error) {
    console.error('Error fetching user role:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/users/:id/role - update user role
router.patch('/:id/role', async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role || !['student', 'teacher', 'admin'].includes(role)) {
    return res.status(400).json({ error: "Role must be 'student', 'teacher', or 'admin'" });
  }
  try {
    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, role: true },
    });
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Get all unique users enrolled in any course created by a specific teacher, with their courses
router.get('/enrolled-in-teacher-courses/:teacherId', async (req: Request, res: Response) => {
  try {
    const { teacherId } = req.params;
    // Find all courses created by this teacher
    const courses = await prisma.course.findMany({
      where: { createdById: teacherId },
      select: { id: true, title: true },
    });
    const courseIds = courses.map((c: { id: number }) => c.id);
    // Find all enrollments for these courses
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId: { in: courseIds } },
      include: { user: true, course: { select: { id: true, title: true } } },
    });
    // Group by user
    const userMap: Record<string, any> = {};
    enrollments.forEach((enr: any) => {
      if (!enr.user) return;
      if (!userMap[enr.user.id]) {
        userMap[enr.user.id] = {
          ...enr.user,
          courses: [],
        };
      }
      userMap[enr.user.id].courses.push(enr.course);
    });
    const users = Object.values(userMap);
    res.json(users);
  } catch (error) {
    console.error('Error fetching users for teacher courses:', error);
    res.status(500).json({ error: 'Error fetching users for teacher courses' });
  }
});

export default router;