import { Router } from "express";
import { createEvent, getAllEvents, getEventById, getMyEvents } from "./events.controller";
import upload  from "./events.middleware";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.post("/",authenticate,upload.single("image"),createEvent);
// Get all active events with optional filters
router.get("/",getAllEvents);
router.get("/:eventId",getEventById);
// Get authenticated user's events
router.get("/my-events",authenticate,getMyEvents);

export default router;