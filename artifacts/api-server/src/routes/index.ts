import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import categoriesRouter from "./categories";
import analyticsRouter from "./analytics";
import coursesRouter from "./courses";
import communityRouter from "./community";
import websiteRouter from "./website";
import membershipRouter from "./membership";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(categoriesRouter);
router.use(analyticsRouter);
router.use(coursesRouter);
router.use(communityRouter);
router.use(websiteRouter);
router.use(membershipRouter);

export default router;
