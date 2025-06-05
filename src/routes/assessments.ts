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

// Get leaderboard
router.get('/leaderboard', async (req: Request, res: Response) => {
  try {
    // Get all user scores with user details in a single query
    const leaderboard = await prisma.userScore.groupBy({
      by: ['userId', 'email'],
      _sum: {
        score: true,
      },
      _count: {
        assessmentId: true,
      },
      orderBy: {
        _sum: {
          score: 'desc',
        },
      },
    });

    const leaderboardWithUsers = leaderboard.map((entry: any) => {
      const totalScore = entry._sum?.score || 0;
      const assessmentCount = entry._count?.assessmentId || 0;
      const averageScore = assessmentCount > 0 
        ? Math.round(totalScore / assessmentCount)
        : 0;

      return {
        userId: entry.userId,
        userEmail: entry.email,
        totalScore,
        assessmentCount,
        averageScore,
      };
    });

    res.json(leaderboardWithUsers);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ 
      error: 'Error fetching leaderboard',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get single assessment
router.get('/:id', [
  param('id').isInt().withMessage('Invalid assessment ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const assessmentId = parseInt(req.params.id);
    if (isNaN(assessmentId)) {
      return res.status(400).json({ error: 'Invalid assessment ID format' });
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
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
  body('createdById').isString().withMessage('createdById is required'),
  body('courseId').isInt().withMessage('courseId is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, questions, createdById, courseId } = req.body;

    // Check that the course exists and is owned by this teacher
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { createdById: true },
    });
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (course.createdById !== createdById) {
      return res.status(403).json({ error: 'You can only create assessments for your own courses' });
    }

    const assessment = await prisma.assessment.create({
      data: {
        title,
        createdById,
        courseId,
        questions: {
          create: questions.map((q: any) => ({
            text: q.text,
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
        course: true,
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

// Submit assessment
router.post('/submit', [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('assessmentId').isInt().withMessage('Valid assessment ID is required'),
  body('selectedOptions').isObject().withMessage('Selected options are required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { userId, assessmentId, selectedOptions } = req.body;

    // Validate userId is a non-empty string
    if (typeof userId !== 'string' || !userId) {
      return res.status(400).json({ error: 'Invalid userId format' });
    }

    // Fetch the assessment to get the correct answers
    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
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

    // Calculate the score
    let correctAnswers = 0;
    let totalQuestions = assessment.questions.length;

    assessment.questions.forEach((question: any) => {
      const selectedOptionId = selectedOptions[question.id];
      if (selectedOptionId) {
        const selectedOption = question.options.find((opt: any) => opt.id === selectedOptionId);
        if (selectedOption && selectedOption.isCorrect) {
          correctAnswers++;
        }
      }
    });

    // Fetch user email
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const userEmail = user?.email || '';

    // Save the score to the UserScore table
    const userScore = await prisma.userScore.upsert({
      where: {
        userId_assessmentId: {
          userId: userId,
          assessmentId: assessmentId,
        },
      },
      update: {
        score: correctAnswers,
        email: userEmail,
      },
      create: {
        userId: userId,
        assessmentId: assessmentId,
        score: correctAnswers,
        email: userEmail,
      },
    });

    res.json({
      score: correctAnswers,
      totalQuestions: totalQuestions,
      percentage: Math.round((correctAnswers / totalQuestions) * 100),
      userScore: userScore
    });
  } catch (error) {
    console.error('Error submitting assessment:', error);
    res.status(500).json({ error: 'Error submitting assessment' });
  }
});

// Get all assessments for a student (only for enrolled courses)
router.get('/student/:userId', [
  param('userId').isString().withMessage('Invalid user ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { userId } = req.params;
    // Find all courseIds the user is enrolled in
    const enrollments = await prisma.enrollment.findMany({
      where: { userId },
      select: { courseId: true },
    });
    const courseIds = enrollments.map((e: any) => e.courseId);
    if (courseIds.length === 0) {
      return res.json([]);
    }
    // Find all assessments for these courses
    const assessments = await prisma.assessment.findMany({
      where: { courseId: { in: courseIds } },
      include: {
        questions: { include: { options: true } },
        course: true,
      },
    });
    res.json(assessments);
  } catch (error) {
    console.error('Error fetching student assessments:', error);
    res.status(500).json({ error: 'Error fetching student assessments' });
  }
});

// Get all assessments created by a teacher
router.get('/teacher/:userId', [
  param('userId').isString().withMessage('Invalid user ID'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { userId } = req.params;
    const assessments = await prisma.assessment.findMany({
      where: { createdById: userId },
      include: {
        questions: { include: { options: true } },
        course: true,
      },
    });
    res.json(assessments);
  } catch (error) {
    console.error('Error fetching teacher assessments:', error);
    res.status(500).json({ error: 'Error fetching teacher assessments' });
  }
});

// Assessment-specific leaderboard
router.get('/:id/leaderboard', async (req, res) => {
  try {
    const assessmentId = parseInt(req.params.id);
    const scores = await prisma.userScore.findMany({
      where: { assessmentId },
      orderBy: { score: 'desc' },
      take: 10,
      include: { user: { select: { email: true, id: true } } },
    });
    res.json(scores.map((s: any, i: number) => ({
      rank: i + 1,
      userId: s.userId,
      email: s.user.email,
      score: s.score,
    })));
  } catch (error) {
    console.error('Error fetching assessment leaderboard:', error);
    res.status(500).json({ error: 'Error fetching leaderboard' });
  }
});

// Global leaderboard (sum of all assessment scores)
router.get('/global/leaderboard', async (req, res) => {
  try {
    const leaderboard = await prisma.userScore.groupBy({
      by: ['userId'],
      _sum: { score: true },
      _count: { assessmentId: true },
      orderBy: { _sum: { score: 'desc' } },
    });

    const leaderboardWithUsers = await Promise.all(
      leaderboard.map(async (entry: any) => {
        const user = await prisma.user.findUnique({
          where: { id: entry.userId },
          select: { email: true, role: true },
        });
        const totalScore = entry._sum.score || 0;
        const assessmentCount = entry._count.assessmentId;
        const averageScore = assessmentCount > 0 ? Math.round(totalScore / assessmentCount) : 0;
        return {
          userId: entry.userId,
          userEmail: user?.email || '',
          userRole: user?.role || 'student',
          totalScore,
          assessmentCount,
          averageScore,
        };
      })
    );

    res.json(leaderboardWithUsers);
  } catch (error) {
    console.error('Error fetching global leaderboard:', error);
    res.status(500).json({ error: 'Error fetching global leaderboard' });
  }
});

// Get leaderboard for a specific assessment
router.get('/leaderboard/:assessmentId', async (req: Request, res: Response) => {
  try {
    const assessmentId = parseInt(req.params.assessmentId);
    if (isNaN(assessmentId)) {
      return res.status(400).json({ error: 'Invalid assessment ID' });
    }
    const scores = await prisma.userScore.findMany({
      where: { assessmentId },
      orderBy: { score: 'desc' },
      include: {
        user: { select: { id: true, email: true, role: true } },
      },
    });
    const leaderboard = scores.map((entry) => ({
      userId: entry.userId,
      userEmail: entry.email,
      userRole: entry.user?.role,
      score: entry.score,
      createdAt: entry.createdAt,
    }));
    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching assessment leaderboard:', error);
    res.status(500).json({ error: 'Error fetching assessment leaderboard' });
  }
});

export default router;