import express, { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { body, param, validationResult } from 'express-validator';

const router = express.Router();

// Get all team invites for a user (for notifications)
router.get('/invites', async (req: Request, res: Response) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  try {
    const invites = await prisma.teamMember.findMany({
      where: {
        userId: String(userId),
        status: 'pending',
      },
      include: {
        team: true,
        user: true,
        invitedBy: true,
      },
    });
    res.json(invites);
  } catch (error) {
    console.error('Error fetching team invites:', error);
    res.status(500).json({ error: 'Error fetching team invites' });
  }
});

// 1. Create a team for a hackathon
router.post('/', [
  body('name').notEmpty().withMessage('Team name is required'),
  body('hackathonId').isInt().withMessage('Valid hackathonId is required'),
  body('userId').notEmpty().withMessage('Creator userId is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { name, hackathonId, userId } = req.body;
    // Create team
    const team = await prisma.team.create({
      data: {
        name,
        hackathonId: Number(hackathonId),
        members: {
          create: {
            userId,
            role: 'leader',
            status: 'accepted',
            acceptedAt: new Date(),
          },
        },
      },
      include: {
        members: true,
      },
    });
    res.status(201).json(team);
  } catch (error) {
    console.error('Error creating team:', error);
    res.status(500).json({ error: 'Error creating team' });
  }
});

// 2. Invite a user to a team
router.post('/:teamId/invite', [
  param('teamId').isInt().withMessage('Valid teamId required'),
  body('userId').notEmpty().withMessage('UserId to invite is required'),
  body('invitedById').notEmpty().withMessage('Inviter userId is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    const { userId, invitedById } = req.body;
    // Check if already a member or invited
    const existing = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: Number(teamId), userId } },
    });
    if (existing) {
      return res.status(400).json({ error: 'User already invited or a member' });
    }
    const invite = await prisma.teamMember.create({
      data: {
        teamId: Number(teamId),
        userId,
        invitedById,
        status: 'pending',
        invitedAt: new Date(),
      },
    });
    res.status(201).json(invite);
  } catch (error) {
    console.error('Error inviting user:', error);
    res.status(500).json({ error: 'Error inviting user' });
  }
});

// 3. Respond to an invite (accept/reject)
router.post('/:teamId/invite/respond', [
  param('teamId').isInt().withMessage('Valid teamId required'),
  body('userId').notEmpty().withMessage('UserId is required'),
  body('response').isIn(['accepted', 'rejected']).withMessage('Response must be accepted or rejected'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    const { userId, response } = req.body;
    const member = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: Number(teamId), userId } },
    });
    if (!member) {
      return res.status(404).json({ error: 'Invite not found' });
    }
    if (member.status !== 'pending') {
      return res.status(400).json({ error: 'Invite already responded to' });
    }
    const updated = await prisma.teamMember.update({
      where: { teamId_userId: { teamId: Number(teamId), userId } },
      data: {
        status: response,
        acceptedAt: response === 'accepted' ? new Date() : null,
      },
    });
    res.json(updated);
  } catch (error) {
    console.error('Error responding to invite:', error);
    res.status(500).json({ error: 'Error responding to invite' });
  }
});

// 4. List invites for a team
router.get('/:teamId/invites', [
  param('teamId').isInt().withMessage('Valid teamId required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    const invites = await prisma.teamMember.findMany({
      where: { teamId: Number(teamId) },
      include: { user: true },
    });
    res.json(invites);
  } catch (error) {
    console.error('Error fetching invites:', error);
    res.status(500).json({ error: 'Error fetching invites' });
  }
});

// 5. Submit a project for a team
router.post('/:teamId/submit', [
  param('teamId').isInt().withMessage('Valid teamId required'),
  body('githubUrl').optional(),
  body('liveUrl').optional(),
  body('reportUrl').optional(),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    let { githubUrl, liveUrl, reportUrl } = req.body;
    // Convert empty strings to null
    githubUrl = githubUrl || null;
    liveUrl = liveUrl || null;
    reportUrl = reportUrl || null;
    // Upsert project submission
    const submission = await prisma.projectSubmission.upsert({
      where: { teamId: Number(teamId) },
      update: { githubUrl, liveUrl, reportUrl, submittedAt: new Date() },
      create: {
        teamId: Number(teamId),
        githubUrl,
        liveUrl,
        reportUrl,
      },
    });
    res.status(201).json(submission);
  } catch (error) {
    console.error('Error submitting project:', error);
    res.status(500).json({ error: 'Error submitting project' });
  }
});

// Approve a team
router.patch('/:teamId/approve', [
  param('teamId').isInt().withMessage('Valid teamId required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    const team = await prisma.team.update({
      where: { id: Number(teamId) },
      data: { status: 'approved' },
    });
    res.json(team);
  } catch (error) {
    console.error('Error approving team:', error);
    res.status(500).json({ error: 'Error approving team' });
  }
});

// Reject a team
router.patch('/:teamId/reject', [
  param('teamId').isInt().withMessage('Valid teamId required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    const team = await prisma.team.update({
      where: { id: Number(teamId) },
      data: { status: 'rejected' },
    });
    res.json(team);
  } catch (error) {
    console.error('Error rejecting team:', error);
    res.status(500).json({ error: 'Error rejecting team' });
  }
});

// Get team details by ID (with members and project submission)
router.get('/:teamId', [
  param('teamId').isInt().withMessage('Valid teamId required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { teamId } = req.params;
    const team = await prisma.team.findUnique({
      where: { id: Number(teamId) },
      include: {
        members: {
          include: { user: true }
        },
        projectSubmission: true,
      },
    });
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }
    res.json(team);
  } catch (error) {
    console.error('Error fetching team:', error);
    res.status(500).json({ error: 'Error fetching team' });
  }
});

export default router; 