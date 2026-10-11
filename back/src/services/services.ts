import {UserService} from "./user-service.ts";
import type {PrismaClient} from "../generated/client.ts";

export interface Services {
    userService: UserService;
}

export function createServices(prisma : PrismaClient): Services {
    return {
        userService: new UserService(prisma),
    };
}