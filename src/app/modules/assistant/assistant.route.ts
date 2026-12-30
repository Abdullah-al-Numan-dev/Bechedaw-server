import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { assistantService } from "./assistant.service.js";
import { chatSchema } from "./assistant.validation.js";

const router = Router();

// Protects your free Gemini quota
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  message: { success: false, message: "Too many messages. Please wait a minute." },
});

router.post("/chat", limiter, validateBody(chatSchema), async (req, res) => {
  const data = await assistantService.chat(req.body);
  sendResponse(res, { message: "Assistant replied", data });
});

export default router;