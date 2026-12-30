import { Router } from "express";
import { createEvent, getAllEvents, getEventById, getMyEvents, updateEvent } from "./events.controller";
import upload  from "./events.middleware";
import { authenticate } from "../auth/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const router = Router();

router.post("/",authenticate,upload.single("image"),createEvent);
router.get("/",getAllEvents);
router.get("/:eventId",getEventById);
router.get("/my-events",authenticate,getMyEvents);
router.patch("/:eventId",authenticate,authorize("ADMIN"),updateEvent);
export default router;