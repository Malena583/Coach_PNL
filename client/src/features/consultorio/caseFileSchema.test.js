import assert from 'node:assert/strict';
import test from 'node:test';
import { demographicsSchema, demandSchema, sessionsSchema } from './caseFileSchema.js';

const adultDemographics = {
  userId: '',
  name: 'Persona de prueba',
  birthDate: '1990-05-04',
  contact: '555-0100',
  occupation: 'Ocupación de prueba',
  startDate: '2026-01-02',
  referredBy: 'Consulta directa',
  consentAcceptedAt: new Date().toISOString().slice(0, 16),
  guardianName: '',
  guardianConsent: false,
  frequency: 'Semanal',
  sessionDuration: 60,
  fee: '150',
  currency: 'pyg',
  status: 'ACTIVE',
};

test('client demographics requires guardian name and consent for minors', async () => {
  await demographicsSchema.validate(adultDemographics);
  await assert.rejects(
    demographicsSchema.validate({
      ...adultDemographics,
      birthDate: '2015-05-04',
    }),
    /nombre del tutor es obligatorio/,
  );
  await assert.rejects(
    demographicsSchema.validate({
      ...adultDemographics,
      birthDate: '2015-05-04',
      guardianName: 'Tutor',
      guardianConsent: false,
    }),
    /consentimiento del tutor es obligatorio/,
  );
});

test('client private schemas reject HTML and duplicate session numbers', async () => {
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
      { number: 1, date: '2026-03-01', topic: '', techniqueIds: [], verbalChanges: '', nonverbalChanges: '', task: '', nextPlan: '' },
      { number: 1, date: '2026-03-08', topic: '', techniqueIds: [], verbalChanges: '', nonverbalChanges: '', task: '', nextPlan: '' },
    ]),
    /No repitas el número de sesión/,
  );
});
