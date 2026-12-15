import PDFDocument from 'pdfkit';
import type { CaseFileService } from './caseFile.service';

type CaseFileDetails = Awaited<ReturnType<CaseFileService['get']>>;

function display(value: unknown): string {
  if (value === null || value === undefined) return 'Sin registro';
  if (typeof value === 'string') return value.trim() || 'Sin registro';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) {
    return value.length ? value.map(display).join(', ') : 'Sin registro';
  }
  return String(value);
}

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return 'Sin registro';
  if (value instanceof Date) {
    if (Number.isNaN(value.valueOf())) return 'Sin registro';
    return [
      String(value.getUTCDate()).padStart(2, '0'),
      String(value.getUTCMonth() + 1).padStart(2, '0'),
      value.getUTCFullYear(),
    ].join('/');
  }

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf())
    ? 'Sin registro'
    : formatDate(parsed);
}

function yesNo(value: unknown): string {
  return value === true ? 'Sí' : value === false ? 'No' : 'Sin registro';
}

function addFooter(
  document: PDFKit.PDFDocument,
  issuedAt: string,
  pageNumber: number,
) {
  const previousX = document.x;
  const previousY = document.y;
  const headerY = 18;
  document
    .save()
    .font('Helvetica')
    .fontSize(8)
    .fillColor('gray')
    .text(`Fecha de emisión: ${issuedAt}`, 50, headerY, {
      lineBreak: false,
    })
    .text(`Página ${pageNumber}`, 50, headerY, {
      align: 'right',
      lineBreak: false,
      width: document.page.width - 100,
    })
    .restore();
  document.x = previousX;
  document.y = previousY;
}

export function createCaseFilePdf(
  caseFile: CaseFileDetails,
): PDFKit.PDFDocument {
  const issuedAt = formatDate(new Date());
  const document = new PDFDocument({
    size: 'LETTER',
    margins: { top: 48, bottom: 88, left: 50, right: 50 },
    bufferPages: true,
    compress: false,
    info: { Title: 'Ficha de consultorio', Author: 'Consultorio' },
  });
  const field = (label: string, value: unknown) => {
    document
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('black')
      .text(`${label}: `, { continued: true });
    document
      .font('Helvetica')
      .fontSize(10)
      .fillColor('black')
      .text(display(value), { paragraphGap: 3 });
  };
  const section = (title: string) => {
    const contentBottom = document.page.height - document.page.margins.bottom;
    if (document.y + 40 > contentBottom) document.addPage();
    document.moveDown(0.7);
    document
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('black')
      .text(title);
    document
      .moveDown(0.2)
      .moveTo(50, document.y)
      .lineTo(document.page.width - 50, document.y)
      .lineWidth(0.5)
      .strokeColor('gray')
      .stroke()
      .moveDown(0.4);
  };
  const dateField = (label: string, value: string | Date | null | undefined) =>
    field(label, formatDate(value));

  document
    .font('Helvetica-Bold')
    .fontSize(20)
    .fillColor('black')
    .text('Ficha de consultorio');

  section('Datos');
  field('Nombre', caseFile.name);
  dateField('Fecha de nacimiento', caseFile.birthDate);
  field('Contacto', caseFile.contact);
  field('Ocupación', caseFile.occupation);
  dateField('Inicio del proceso', caseFile.startDate);
  field('Derivado por / consulta directa', caseFile.referredBy);
  field('Nombre del tutor', caseFile.guardianName);
  field('Consentimiento del tutor', caseFile.guardianConsent);
  field('Frecuencia', caseFile.frequency);
  field('Duración de sesión', caseFile.sessionDuration
    ? `${caseFile.sessionDuration} minutos`
    : null);
  const fee = caseFile.fee === null ? Number.NaN : Number(caseFile.fee);
  field(
    'Honorario',
    Number.isFinite(fee)
      ? new Intl.NumberFormat('es-AR', {
          style: 'currency',
          currency: caseFile.currency ?? 'ARS',
        }).format(fee)
      : null,
  );
  field(
    'Estado',
    {
      DRAFT: 'Borrador',
      SUBMITTED: 'Enviada',
      ACTIVE: 'Activa',
      ARCHIVED: 'Archivada',
    }[caseFile.status],
  );
  if (caseFile.archivedAt) dateField('Fecha de archivo', caseFile.archivedAt);

  section('Consentimiento');
  dateField('Fecha de aceptación', caseFile.consent.latest?.acceptedAt);
  field(
    'Medio',
    caseFile.consent.latest?.medium === 'PAPER'
      ? 'Firma en papel'
      : caseFile.consent.latest?.medium === 'DIGITAL'
        ? 'Firma digital'
        : caseFile.consent.latest?.medium === 'VERBAL'
          ? 'Verbal'
          : null,
  );
  field('Versión de la política', caseFile.consent.latest?.policyVersion);
  field('Texto de la política', caseFile.consent.latest?.policy?.text);

  section('Demanda y objetivo');
  const checks =
    caseFile.demand.checks &&
    typeof caseFile.demand.checks === 'object' &&
    !Array.isArray(caseFile.demand.checks)
      ? caseFile.demand.checks as Record<string, unknown>
      : {};
  field('Demanda', caseFile.demand.demand);
  field('Estado presente', caseFile.demand.presentState);
  field('Estado deseado', caseFile.demand.desiredState);
  field('Objetivo', caseFile.demand.objective);
  field('Formulado en positivo', yesNo(checks.positive));
  field('Verificable', yesNo(checks.verifiable));
  field('Bajo su control', yesNo(checks.underControl));
  field('Ecológico para su contexto', yesNo(checks.ecological));
  field('Evidencia verificable', caseFile.demand.evidence);

  section('Historia');
  field('Contexto', caseFile.history.context);
  field('Intentos previos', caseFile.history.previousAttempts);
  field('Terapias previas', caseFile.history.previousTherapies);
  field('Recursos', caseFile.history.resources);
  field('Fortalezas', caseFile.history.strengths);

  section('Perfil PNL');
  const systemValues = Array.isArray(caseFile.profile.systems)
    ? caseFile.profile.systems
    : [];
  const systems = systemValues.map((system: unknown) =>
    system === 'V' ? 'Visual' : system === 'A' ? 'Auditivo' : 'Kinestésico',
  );
  field('Sistemas representacionales', systems);
  field('Metaprogramas', caseFile.profile.metaprograms);
  field('Valores', caseFile.profile.values);
  field('Criterios', caseFile.profile.criteria);
  field('Creencias limitantes', caseFile.profile.limitingBeliefs);
  field('Creencias potenciadoras', caseFile.profile.empoweringBeliefs);
  field('Niveles lógicos', caseFile.profile.logicalLevels);

  section('Sesiones');
  if (caseFile.sessions.length === 0) {
    field('Sesiones registradas', null);
  } else {
    caseFile.sessions.forEach((session) => {
      document
        .moveDown(0.3)
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('black')
        .text(`Sesión ${session.number}`);
      dateField('Fecha', session.date);
      field('Tema', session.topic);
      field('Técnicas', session.techniques.map((technique) => technique.title));
      field('Cambios verbales', session.verbalChanges);
      field('Cambios no verbales', session.nonverbalChanges);
      field('Tarea', session.task);
      field('Plan siguiente', session.nextPlan);
    });
  }

  section('Progreso');
  field('Escala inicial (0-10)', caseFile.progress.initial);
  field('Escala media (0-10)', caseFile.progress.average);
  field('Escala de cierre (0-10)', caseFile.progress.closing);
  field('Ecología', caseFile.progress.ecology);
  field('Logros', caseFile.progress.achievements);
  field('Aprendizajes', caseFile.progress.learnings);
  field('Seguimiento', caseFile.progress.followUp);

  section('Notas');
  field('Señales de derivación', caseFile.privateCoach.referralSignals);
  field('Observaciones privadas', caseFile.privateCoach.observations);
  field('Supervisión', caseFile.privateCoach.supervision);

  const pages = document.bufferedPageRange();
  for (let pageIndex = pages.start; pageIndex < pages.start + pages.count; pageIndex += 1) {
    document.switchToPage(pageIndex);
    addFooter(document, issuedAt, pageIndex + 1);
  }
  document.end();
  return document;
}
