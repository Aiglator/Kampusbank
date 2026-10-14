import type { Request, Response } from 'express';
import { ClientService } from '../services/client.service.ts';
import type { IdParams } from '../validators/common.validator.ts';
import type { ClientListQuery, DeleteClientInput, UpdateClientInput } from '../validators/client.validator.ts';

export const ClientController = {
    // Liste et recherche (?search=) dans la même route
    async list(req: Request, res: Response) {
        res.json(await ClientService.list(req.query as unknown as ClientListQuery));
    },

    async show(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        res.json(await ClientService.show(id));
    },

    async update(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        res.json({ client: await ClientService.update(id, req.body as UpdateClientInput) });
    },

    async remove(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        await ClientService.remove(id, (req.body as DeleteClientInput).confirm);
        res.status(204).end();
    },
};
