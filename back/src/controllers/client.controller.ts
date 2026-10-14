import type { Request, Response } from 'express';
import { ClientService } from '../services/client.service.ts';
import { JournalService } from '../services/journal.service.ts';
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
        const data = req.body as UpdateClientInput;
        const client = await ClientService.update(id, data);
        JournalService.log(req, 'admin.client.update', { client_id: id, email: client.email, fields: Object.keys(data) });
        res.json({ client });
    },

    async remove(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        await ClientService.remove(id, (req.body as DeleteClientInput).confirm);
        JournalService.log(req, 'admin.client.delete', { client_id: id });
        res.status(204).end();
    },
};
