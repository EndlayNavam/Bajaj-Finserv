import { Router } from "express";
import { getIdentityFields } from "../config/identity.js";
import { processHierarchyInput } from "../services/bfhlProcessor.js";

const router = Router();

router.post("/", (req, res, next) => {
  try {
    const payload = req.body ?? {};
    const computed = processHierarchyInput(payload.data);

    res.status(200).json({
      ...getIdentityFields(),
      ...computed
    });
  } catch (error) {
    next(error);
  }
});

export default router;

