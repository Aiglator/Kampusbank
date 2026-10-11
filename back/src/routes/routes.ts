import { Router } from "express";
import { userRoutes } from "./user-routes.ts";
import type {Services} from "../services/services.ts";

export function createRoutes(services: Services) {
    const router = Router();

    router.use("/users", userRoutes(services.userService));

    return router;
}