import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clientDraftSchema,
  consentAcceptanceSchema,
  demographicsSchema,
  demandSchema,
  privacyPolicySchema,
  sessionsSchema,
} from './caseFileSchema.js';

const adultDemographics = {
  clientUserId: '',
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
  fee: '150',
  currency: 'pyg',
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

test('CLIENT draft schema permits partial fields but excludes coach data and HTML', async () => {
  const draft = await clientDraftSchema.validate({
    name: '',
    birthDate: '',
    sessionDuration: '',
    fee: '',
    demand: { demand: 'Quiero mejorar mi comunicación' },
    history: { context: 'Contexto compartido' },
    profile: { beliefs: 'This must not be sent' },
  });
  assert.equal(draft.name, null);
  assert.equal(draft.birthDate, null);
  assert.equal(draft.sessionDuration, null);
  assert.equal(draft.fee, null);
  assert.equal('profile' in draft, false);
  await assert.rejects(
    clientDraftSchema.validate({
      demand: { demand: '<script>alert(1)</script>' },
    }),
    /texto plano/,
  );
});

test('consent requires explicit acceptance and policy text is versioned by the server', async () => {
  await assert.rejects(
    consentAcceptanceSchema.validate({ accepted: false }),
    /Debes aceptar la política de privacidad/,
  );
  const consent = await consentAcceptanceSchema.validate({
    accepted: true,
  });
  assert.equal(consent.accepted, true);
  const policy = await privacyPolicySchema.validate({
    text: 'Finalidad, responsable, destinatarios, datos sensibles y derechos.',
    requiresReconsent: true,
  });
  assert.equal(policy.requiresReconsent, true);
  const demographics = await demographicsSchema.validate({
    ...adultDemographics,
    currency: undefined,
  });
  assert.equal(demographics.currency, 'ARS');
});
