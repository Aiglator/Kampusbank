import { z } from 'zod';

const compteId = z.coerce.number('Compte invalide').int('Compte invalide').positive('Compte invalide');

// "12,50", "12.5" ou 12.5 -> "12.50" ; positif, 2 décimales maximum, 1 € minimum
const amount = z
    .union([z.string(), z.number()], 'Montant requis')
    .transform((value) => String(value).trim().replace(',', '.'))
    .pipe(
        z.string()
            .regex(/^\d+(\.\d{1,2})?$/, 'Montant invalide : nombre positif avec 2 décimales maximum')
            .refine((value) => Number(value) >= 1, 'Montant minimum : 1 €'),
    );

const label = z.string().trim().max(255, 'Libellé trop long (255 caractères maximum)').optional()
    .transform((value) => value || undefined);

// Accepte les espaces ou l'absence de tirets, renvoie le format FR76-YBNK-XXXX-XXXX-XXXX-XXXX-XXX
const iban = z.string()
    .transform((value) => value.replace(/[^0-9a-z]/gi, '').toUpperCase())
    .pipe(z.string().regex(/^FR76YBNK\d{19}$/, 'IBAN invalide (format FR76-YBNK-XXXX-XXXX-XXXX-XXXX-XXX)'))
    .transform((value) => ['FR76', 'YBNK', ...value.slice(8).match(/.{1,4}/g)!].join('-'));

export const depositSchema = z.object({ compte_id: compteId, amount, label });

export const withdrawSchema = z.object({
    compte_id: compteId,
    amount: amount.refine((value) => Number(value) <= 1000, 'Montant maximum par retrait : 1 000 €'),
    label,
});

// Vers un de ses comptes (to_compte_id) ou vers n'importe quel compte KampusBank (to_iban)
export const transferSchema = z.object({
    from_compte_id: compteId,
    to_compte_id: compteId.optional(),
    to_iban: iban.optional(),
    amount,
    label,
}).refine(
    (data) => (data.to_compte_id === undefined) !== (data.to_iban === undefined),
    'Indiquez soit un compte destinataire, soit un IBAN',
);

export type DepositInput = z.infer<typeof depositSchema>;
export type WithdrawInput = z.infer<typeof withdrawSchema>;
export type TransferInput = z.infer<typeof transferSchema>;
