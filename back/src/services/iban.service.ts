import { randomInt } from 'node:crypto';

// Format KampusBank : FR76-YBNK-XXXX-XXXX-XXXX-XXXX-XXX (19 chiffres aléatoires)
export const generateIban = () => {
    const digits = Array.from({ length: 19 }, () => randomInt(10)).join('');
    const groups = digits.match(/.{1,4}/g)!;
    return ['FR76', 'YBNK', ...groups].join('-');
};
