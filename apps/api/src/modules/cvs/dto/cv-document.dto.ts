import { createZodDto } from 'nestjs-zod';
import { createCvDocumentSchema, updateCvDocumentSchema } from '@ltwnc/shared';

export class CreateCvDocumentDto extends createZodDto(createCvDocumentSchema) {}

export class UpdateCvDocumentDto extends createZodDto(updateCvDocumentSchema) {}
