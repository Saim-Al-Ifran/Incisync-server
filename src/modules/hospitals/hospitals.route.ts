
import { Router } from "express";
import { createHospital, updateHospital } from "./hospitals.controller";

import { authenticate } from "../auth/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import upload  from "../events/events.middleware";

const router = Router();

router.post("/admin/hospitals",authenticate,authorize("ADMIN"),upload.single("image"),createHospital);
router.patch("/admin/hospitals/:id", authenticate,authorize("ADMIN"),upload.single("image"),updateHospital);

export default router;
