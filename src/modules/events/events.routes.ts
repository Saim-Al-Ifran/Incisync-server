import { Router } from "express";
import {
  cleanupExpiredEvents,
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  getMyEvents,
  updateEvent
} from "./events.controller";
import upload  from "./events.middleware";
import { authenticate } from "../auth/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const router = Router();

router.post("/",authenticate,upload.single("image"),createEvent);
router.get("/",getAllEvents);
router.get("/:eventId",getEventById);
router.get("/my-events",authenticate,getMyEvents);
router.patch("/:eventId",authenticate,authorize("ADMIN"),updateEvent);
router.delete("/:eventId",authenticate,authorize("ADMIN"),deleteEvent);
router.post("/cleanup",authenticate,authorize("ADMIN"),cleanupExpiredEvents);

export default router;