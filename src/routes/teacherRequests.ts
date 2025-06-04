import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// POST /api/teacher-requests
router.post("/", async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }
    // Check if a pending or approved request already exists
    const existing = await prisma.teacherRequest.findFirst({
      where: {
        userId,
        status: { in: ["pending", "approved"] },
      },
    });
    if (existing) {
      return res.status(409).json({ error: "Request already exists", status: existing.status });
    }
    const request = await prisma.teacherRequest.create({
      data: {
        userId,
        status: "pending",
      },
    });
    return res.status(201).json(request);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/teacher-requests (list all, optionally filter by status)
router.get("/", async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status: String(status) } : {};
    const requests = await prisma.teacherRequest.findMany({
      where,
      include: { user: true },
      orderBy: { createdAt: "desc" },
    });
    return res.json(requests);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/teacher-requests/:id (approve/reject)
router.patch("/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'rejected'
  if (!status || !["approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
  }
  try {
    // Update the request
    const request = await prisma.teacherRequest.update({
      where: { id: Number(id) },
      data: { status },
      include: { user: true },
    });
    // If approved, update the user's role
    if (status === "approved") {
      await prisma.user.update({
        where: { id: request.userId },
        data: { role: "teacher" },
      });
    }
    return res.json(request);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router; 