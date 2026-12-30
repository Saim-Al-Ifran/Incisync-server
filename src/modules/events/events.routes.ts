import { Router } from "express";
import { createEvent, getMyEvents } from "./events.controller";
import upload  from "./events.middleware";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.post("/",authenticate,upload.single("image"),createEvent);
// Get authenticated user's events
router.get("/my-events",authenticate,getMyEvents);

export default router;