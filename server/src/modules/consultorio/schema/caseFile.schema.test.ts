import assert from 'node:assert/strict';
import test from 'node:test';
import {
  caseFileDemographicsSchema,
  demandSchema,
  sessionsSchema,
} from './caseFile.schema';

const adultCaseFile = {
  userId: '',
  name: 'Persona de prueba',
  birthDate: '1990-05-04',
  contact: '555-0100',
  occupation: 'Ocupación de prueba',
  startDate: '2026-01-02',
  referredBy: 'Consulta directa',
  consentAcceptedAt: new Date().toISOString(),
  guardianName: '',
  guardianConsent: false,
  frequency: 'Semanal',
  sessionDuration: 60,
  fee: 100,
  currency: 'pyg',
  status: 'ACTIVE',
};

test('demographics requires guardian identity and consent for minors', async () => {
  await caseFileDemographicsSchema.validate(adultCaseFile);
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
