import assert from 'node:assert/strict';
import test from 'node:test';
import {
  caseFileCreateSchema,
  caseFileDemographicsSchema,
  consentAcceptanceSchema,
  demandSchema,
  sessionsSchema,
} from './caseFile.schema';

const adultCaseFile = {
  name: 'Persona de prueba',
  birthDate: '1990-05-04',
  contact: '555-0100',
  occupation: 'Ocupación de prueba',
  startDate: '2026-01-02',
  referredBy: 'Consulta directa',
  guardianName: '',
  guardianConsent: false,
  frequency: 'Semanal',
  sessionDuration: 60,
  fee: 100,
  currency: 'pyg',
  consentMedium: 'PAPER',
};

test('demographics requires guardian identity and consent for minors', async () => {
  const normalized = await caseFileDemographicsSchema.validate(adultCaseFile);
  assert.equal(normalized.currency, 'PYG');
  const withDefaultCurrency = await caseFileDemographicsSchema.validate({
    ...adultCaseFile,
    currency: undefined,
  });
  assert.equal(withDefaultCurrency.currency, 'ARS');
  await assert.rejects(
    caseFileDemographicsSchema.validate({
      ...adultCaseFile,
      birthDate: '2015-05-04',
      guardianName: '',
      guardianConsent: false,
    }),
    /nombre del tutor es obligatorio/,
  );
  await assert.rejects(
    caseFileDemographicsSchema.validate({
      ...adultCaseFile,
      birthDate: '2015-05-04',
      guardianName: 'Tutor',
      guardianConsent: false,
    }),
    /consentimiento del tutor es obligatorio/,
  );
});

test('manual case files require a consent medium and never accept client timestamps', async () => {
  await assert.rejects(
    caseFileCreateSchema.validate({
      ...adultCaseFile,
      consentMedium: undefined,
      consentAcceptedAt: '2026-03-01T10:00:00.000Z',
    }),
  );
  const created = await caseFileCreateSchema.validate({
    ...adultCaseFile,
    consentAcceptedAt: '2026-03-01T10:00:00.000Z',
  });
  assert.equal(created.consentMedium, 'PAPER');
  assert.equal('consentAcceptedAt' in created, false);
  await assert.rejects(
    consentAcceptanceSchema.validate({ accepted: false }),
    /Debes aceptar la política de privacidad/,
  );
  assert.equal(await consentAcceptanceSchema.validate({ accepted: true }).then(
    ({ accepted }) => accepted,
  ), true);
});

test('private case sections reject HTML and enforce goal checks and unique sessions', async () => {
  await assert.rejects(
    demandSchema.validate({
      demand: '<b>Demanda</b>',
      presentState: '',
      desiredState: '',
      objective: '',
      checks: {
        positive: false,
        verifiable: false,
        underControl: false,
        ecological: false,
      },
      evidence: '',
    }),
  );
  await assert.rejects(
    sessionsSchema.validate([
      {
        number: 1,
        date: '2026-03-01',
        topic: '',
        techniqueIds: [],
        verbalChanges: '',
        nonverbalChanges: '',
        task: '',
        nextPlan: '',
      },
      {
        number: 1,
        date: '2026-03-08',
        topic: '',
        techniqueIds: [],
        verbalChanges: '',
        nonverbalChanges: '',
        task: '',
        nextPlan: '',
      },
    ]),
    /No repitas el número de sesión/,
  );
});
