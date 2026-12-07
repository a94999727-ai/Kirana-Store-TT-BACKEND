
import express from "express";

import authValidation  from "../middlewares/auth.middleware.js";
import { adminMiddleware } from "../middlewares/admin.middleware.js";

import {getBusinessReports} from "../controllers/report.controller.js";

const router = express.Router();

router.get(
  "/",
  authValidation,
  adminMiddleware,
  getBusinessReports
);

export default router;
