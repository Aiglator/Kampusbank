import type {PrismaClient} from "@prisma/client/extension";
import bcrypt from "bcrypt";
import type {RegisterInput} from "../dto/user-dto.ts";

export class UserService {
    private prisma: PrismaClient;

    constructor(prisma : PrismaClient)
    {
        this.prisma = prisma;
    }

    public async register(input: RegisterInput): Promise<void>
    {
        const { password, ...rest } = input;
        const hash = await bcrypt.hash(password, 12);

        this.prisma.User.create(
            {
                data: { ...rest, password: hash },
                omit: { password: true },
            }
        );
    }
}