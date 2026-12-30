import { Router } from "express";
import { requireApprovedSeller, requireRole, verifyToken } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { orderService } from "./order.service.js";
import { checkoutSchema, listOrdersSchema } from "./order.validation.js";

const router = Router();
router.use(verifyToken);

router.post("/", requireRole("user", "seller"), validateBody(checkoutSchema), async (req, res) => {
  const data = await orderService.checkout(req.user!.id, req.body);
  sendResponse(res, { statusCode: 201, message: "Order ready for payment", data });
});

router.get("/my", requireRole("user", "seller"), async (req, res) => {
  const query = listOrdersSchema.parse(req.query);
  const { items, meta } = await orderService.list(query, { buyerId: req.user!.id });
  sendResponse(res, { message: "Your orders retrieved", data: items, meta });
});

router.get("/sales", requireApprovedSeller, async (req, res) => {
  const query = listOrdersSchema.parse(req.query);
  const { items, meta } = await orderService.list(query, { sellerId: req.user!.id });
  sendResponse(res, { message: "Your sales retrieved", data: items, meta });
});

router.get("/manage", requireRole("admin"), async (req, res) => {
  const { items, meta } = await orderService.list(listOrdersSchema.parse(req.query));
  sendResponse(res, { message: "All orders retrieved", data: items, meta });
});

router.get("/:id", async (req, res) => {
  const data = await orderService.getOne(String(req.params.id), req.user!);
  sendResponse(res, { message: "Order retrieved", data });
});

router.patch("/:id/ship", requireApprovedSeller, async (req, res) => {
  const data = await orderService.ship(String(req.params.id), req.user!);
  sendResponse(res, { message: "Order marked as shipped", data });
});

router.patch("/:id/deliver", async (req, res) => {
  const data = await orderService.deliver(String(req.params.id), req.user!);
  sendResponse(res, { message: "Order marked as delivered", data });
});

router.patch("/:id/cancel", async (req, res) => {
  await orderService.cancel(String(req.params.id), req.user!);
  sendResponse(res, { message: "Order cancelled" });
});

export default router;