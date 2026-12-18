import assert from 'node:assert/strict';
import test from 'node:test';
import { answerInquirySchema, createInquirySchema } from './inquiries.schema';

test('inquiry creation accepts plain text up to the defined limit and a VAK channel', async () => {
  await assert.doesNotReject(
    createInquirySchema.validate({
      goal: 'Quiero trabajar mi confianza',
      vakChannel: 'VISUAL',
    }),
  );
  await assert.rejects(
    createInquirySchema.validate({
      goal: `<p>${'x'.repeat(1000)}</p>`,
      vakChannel: 'VISUAL',
    }),
  );
  await assert.rejects(
    createInquirySchema.validate({ goal: 'Objetivo', vakChannel: 'OTRO' }),
  );
});

test('inquiry answer is bounded plain text and allows no recommendation', async () => {
  await assert.doesNotReject(
    answerInquirySchema.validate({ reply: 'Aquí tienes una orientación.' }),
  );
  await assert.rejects(
    answerInquirySchema.validate({ reply: `<em>${'x'.repeat(2000)}</em>` }),
  );
});
