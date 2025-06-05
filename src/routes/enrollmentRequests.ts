import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// POST /api/enrollment-requests
router.post("/", async (req, res) => {
  try {
    const { userId, courseId } = req.body;
    if (!userId || !courseId) {
      return res.status(400).json({ error: "userId and courseId are required" });
    }
    // Check if a pending or approved request already exists
    const existing = await prisma.enrollmentRequest.findFirst({
      where: {
        userId,
        courseId,
        status: { in: ["pending", "approved"] },
      },
    });
    if (existing) {
      return res.status(409).json({ error: "Request already exists", status: existing.status });
    }
    const request = await prisma.enrollmentRequest.create({
      data: {
        userId,
        courseId,
        status: "pending",
      },
    });
    return res.status(201).json(request);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/enrollment-requests?teacherId=... (list all pending requests for teacher's courses)
router.get("/", async (req, res) => {
  const { teacherId, userId, courseId } = req.query;
  try {
    if (teacherId) {
      // Find all courses created by this teacher
      const courses = await prisma.course.findMany({
        where: { createdById: String(teacherId) },
        select: { id: true },
      });
      const courseIds = courses.map((c: { id: number }) => c.id);
      // Find all pending requests for these courses
      const requests = await prisma.enrollmentRequest.findMany({
        where: {
          courseId: { in: courseIds },
          status: "pending",
        },
        include: { user: true, course: true },
        orderBy: { createdAt: "desc" },
      });
      return res.json(requests);
    }
    // Existing: fetch status for a specific user/course
    if (userId && courseId) {
      const req = await prisma.enrollmentRequest.findFirst({
        where: { userId: String(userId), courseId: Number(courseId) },
      });
      return res.json(req || {});
    }
    // Default: return all requests
    const all = await prisma.enrollmentRequest.findMany({
      include: { user: true, course: true },
      orderBy: { createdAt: "desc" },
    });
    return res.json(all);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/enrollment-requests/:id (approve or reject)
router.patch("/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'rejected'
  if (!status || (status !== "approved" && status !== "rejected")) {
    return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
  }
  try {
    // Update the request
    const request = await prisma.enrollmentRequest.update({
      where: { id: Number(id) },
      data: { status },
      include: { user: true, course: true },
    });
    if (status === "approved") {
      // Create Enrollment if not already present
      const existing = await prisma.enrollment.findFirst({
        where: { userId: request.userId, courseId: request.courseId },
      });
      if (!existing) {
        await prisma.enrollment.create({
          data: {
            userId: request.userId,
            courseId: request.courseId,
          },
        });
      }
    }
    // If rejected, do nothing else
    return res.json(request);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router; 