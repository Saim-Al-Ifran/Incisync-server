
import { Router } from "express";
import { createHospital, deleteHospital, getAllHospitals, getHospitalById, getNearbyHospitals, updateHospital } from "./hospitals.controller";

import { authenticate } from "../auth/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import upload  from "../events/events.middleware";

const router = Router();

router.get("/hospitals",authenticate, getAllHospitals);
router.get("/hospitals/nearby", authenticate, getNearbyHospitals);
router.post("/admin/hospitals",authenticate,authorize("ADMIN"),upload.single("image"),createHospital);
router.patch("/admin/hospitals/:id", authenticate,authorize("ADMIN"),upload.single("image"),updateHospital);
router.delete("/hospitals/:id", authenticate,authorize("ADMIN"),deleteHospital);
router.get("/hospitals/:id", getHospitalById);
export default router;
