import { Router } from "express";
import { createEvent } from "./events.controller";
import upload  from "./events.middleware";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.post(
  "/",
  authenticate,
  upload.single("image"),
  createEvent
);

export default router;