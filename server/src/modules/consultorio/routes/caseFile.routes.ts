import { Router } from 'express';
import { authorize } from '../../../common/middleware/authorize';
import { authenticate } from '../../../common/middleware/authenticate';
import {
  validate,
  validateParams,
  validateQuery,
} from '../../../common/middleware/validate';
import {
  caseFileCreateSchema,
  caseFileIdParamsSchema,
  caseFileListQuerySchema,
  caseFileSectionSchemas,
  clientDeclaredUpdateSchema,
  consentAcceptanceSchema,
  privacyPolicySchema,
} from '../schema/caseFile.schema';
import * as controller from '../controller/caseFile.controller';

const caseFileRouter = Router();

caseFileRouter.get(
  '/me/erasure-request',
  authenticate,
  authorize('casefile:read_own'),
  controller.getMyErasureRequest,
);
caseFileRouter.post(
  '/me/erasure-request',
  authenticate,
  authorize('casefile:request_erasure_own'),
  controller.requestMyErasure,
);
caseFileRouter.get(
  '/me',
  authenticate,
  authorize('casefile:read_own'),
  controller.getMyCaseFile,
);
caseFileRouter.put(
  '/me',
  authenticate,
  authorize('casefile:update_own'),
  validate(clientDeclaredUpdateSchema),
  controller.updateMyCaseFile,
);
caseFileRouter.post(
  '/me/consent',
  authenticate,
  authorize('casefile:consent_own'),
  validate(consentAcceptanceSchema),
  controller.acceptMyConsent,
);
caseFileRouter.post(
  '/me/submit',
  authenticate,
  authorize('casefile:submit_own'),
  controller.submitMyCaseFile,
);
caseFileRouter.post(
  '/me/revoke',
  authenticate,
  authorize('casefile:revoke_own'),
  controller.revokeMyConsent,
);

caseFileRouter.get(
  '/policies/active',
  authenticate,
  authorize('privacy-policy:read_active'),
  controller.activePrivacyPolicy,
);
caseFileRouter.get(
  '/policies',
  authenticate,
  authorize('privacy-policy:read'),
  controller.listPrivacyPolicies,
);
caseFileRouter.post(
  '/policies',
  authenticate,
  authorize('privacy-policy:create'),
  validate(privacyPolicySchema),
  controller.publishPrivacyPolicy,
);

caseFileRouter.get(
  '/erasure-requests',
  authenticate,
  authorize('casefile:read'),
  controller.listErasureRequests,
);
caseFileRouter.get(
  '/inbox',
  authenticate,
  authorize('casefile:read'),
  controller.listInbox,
);
caseFileRouter.get(
  '/clients',
  authenticate,
  authorize('casefile:read'),
  controller.listClients,
);
caseFileRouter.get(
  '/casefiles',
  authenticate,
  authorize('casefile:read'),
  validateQuery(caseFileListQuerySchema),
  controller.listCaseFiles,
);
caseFileRouter.post(
  '/casefiles',
  authenticate,
  authorize('casefile:create'),
  validate(caseFileCreateSchema),
  controller.createCaseFile,
);
caseFileRouter.get(
  '/casefiles/:id/export',
  authenticate,
  authorize('casefile:read'),
  validateParams(caseFileIdParamsSchema),
  controller.exportCaseFile,
);
caseFileRouter.get(
  '/casefiles/:id',
  authenticate,
  authorize('casefile:read'),
  validateParams(caseFileIdParamsSchema),
  controller.getCaseFile,
);

for (const section of Object.keys(caseFileSectionSchemas) as Array<
  keyof typeof caseFileSectionSchemas
>) {
  caseFileRouter.patch(
    `/casefiles/:id/sections/${section}`,
    authenticate,
    authorize('casefile:update'),
    validateParams(caseFileIdParamsSchema),
    validate(caseFileSectionSchemas[section]),
    controller.updateCaseFileSection(section),
  );
}

caseFileRouter.post(
  '/casefiles/:id/activate',
  authenticate,
  authorize('casefile:update'),
  validateParams(caseFileIdParamsSchema),
  controller.activateCaseFile,
);
caseFileRouter.post(
  '/casefiles/:id/archive',
  authenticate,
  authorize('casefile:archive'),
  validateParams(caseFileIdParamsSchema),
  controller.archiveCaseFile,
);
caseFileRouter.post(
  '/casefiles/:id/erasure-request/resolve',
  authenticate,
  authorize('casefile:delete'),
  validateParams(caseFileIdParamsSchema),
  controller.resolveErasureRequest,
);
caseFileRouter.delete(
  '/casefiles/:id',
  authenticate,
  authorize('casefile:delete'),
  validateParams(caseFileIdParamsSchema),
  controller.eraseCaseFile,
);

export default caseFileRouter;
