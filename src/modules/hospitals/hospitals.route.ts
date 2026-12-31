
import { Router } from "express";
import { createHospital } from "./hospitals.controller";

import { authenticate } from "../auth/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import upload  from "../events/events.middleware";

const router = Router();

router.post("/admin/hospitals",authenticate,authorize("ADMIN"),upload.single("image"),createHospital);

export default router;
