import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireApprovedSeller, requireRole, verifyToken } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { paymentRepository } from "./payment.repository.js";
import { paymentService } from "./payment.service.js";

const router = Router();

const initSchema = z.strictObject({ orderId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid order") });
const refundSchema = z.strictObject({ reason: z.string().trim().min(5).max(200) });
const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// The gateway posts here without a login, so each success is verified with SSLCommerz
const toClient = (res: Response, status: string, orderId = "") =>
  res.redirect(303, `${env.CLIENT_URL}/payment/result?status=${status}&orderId=${orderId}`);

const field = (req: Request, name: string) => String(req.body?.[name] ?? "");

router.post("/success", async (req, res) => {
  try {
    const orderId = await paymentService.confirm(field(req, "tran_id"), field(req, "val_id"));
    toClient(res, "success", orderId);
  } catch (error) {
    console.error("Payment confirmation failed:", error);
    toClient(res, "failed");
  }
});

router.post("/fail", async (req, res) => {
  toClient(res, "failed", await paymentService.fail(field(req, "tran_id")));
});

router.post("/cancel", async (req, res) => {
  toClient(res, "cancelled", await paymentService.fail(field(req, "tran_id")));
});

router.post("/ipn", async (req, res) => {
  if (["VALID", "VALIDATED"].includes(field(req, "status"))) {
    await paymentService.confirm(field(req, "tran_id"), field(req, "val_id"));
  }
  sendResponse(res, { message: "Notification received" });
});

router.use(verifyToken);

router.post("/init", requireRole("user", "seller"), validateBody(initSchema), async (req, res) => {
  const data = await paymentService.initiate(req.body.orderId, req.user!);
  sendResponse(res, { message: "Payment session created", data });
});

const history = async (req: Request, res: Response, owner?: { buyerId?: string; sellerId?: string }) => {
  const { page, limit } = pageSchema.parse(req.query);
  const { items, total } = await paymentRepository.history(page, limit, owner);
  sendResponse(res, {
    message: "Payments retrieved",
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
};

router.get("/my", requireRole("user", "seller"), (req, res) => history(req, res, { buyerId: req.user!.id }));
router.get("/sales", requireApprovedSeller, (req, res) => history(req, res, { sellerId: req.user!.id }));
router.get("/manage", requireRole("admin"), (req, res) => history(req, res));

router.post("/:orderId/refund", requireRole("admin"), validateBody(refundSchema), async (req, res) => {
  await paymentService.refund(String(req.params.orderId), req.body.reason);
  sendResponse(res, { message: "Refund initiated" });
});

export default router;