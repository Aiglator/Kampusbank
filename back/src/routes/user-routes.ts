import { Router } from "express";
import type { UserService } from "../services/user-service.ts";
import {RegisterSchema} from "../dto/user-dto.ts";

export function userRoutes(userService : UserService) {
    const router = Router();

    /**
     * @openapi
     */
    router.post("/register", async (req, res, next) => {
        try {
            const input = RegisterSchema.parse(req.body);
            const user = await userService.register(input);
            res.status(201).json(user);
        } catch (err) {
            next(err);
        }
    });

    return router;
}