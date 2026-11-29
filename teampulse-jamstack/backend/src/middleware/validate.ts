import { Types } from 'mongoose';
import { z } from 'zod';

export const objectId = z.string().refine((v) => /^[a-f\d]{24}$/i.test(v) && Types.ObjectId.isValid(v), {
  message: 'Invalid id',
});
