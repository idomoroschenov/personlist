import { z } from "zod";

export const createPersonSchema = z.strictObject({
    firstName: z.string(),
    lastName: z.string(),
    phoneNumber: z.e164(),

    address: z.strictObject({
        street: z.string(),
        houseNumber: z.string(),
        postalCode: z.string(),
        city: z.string(),
        country: z.string(),
    }),
});

export type CreatePersonRequest = z.infer<typeof createPersonSchema>;

export type Person = CreatePersonRequest & {
    personId: string;
    createdAt: string;
};
