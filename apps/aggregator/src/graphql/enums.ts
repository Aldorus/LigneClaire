import { ROLES } from '@ligne-claire/auth';
import {
  EVENT_SOURCE_ROLES,
  FLUX_KINDS,
  FLUX_RUN_STATUSES,
  FLUX_STATUSES,
  MEDIA_TYPES,
  RUN_TRIGGERS,
  SOURCE_KINDS,
  AI_POLICIES,
  COVERAGE_TYPES,
} from '@ligne-claire/domain';
import { builder } from './builder.js';

export const FluxKindEnum = builder.enumType('FluxKind', { values: [...FLUX_KINDS] });
export const FluxStatusEnum = builder.enumType('FluxStatus', { values: [...FLUX_STATUSES] });
export const FluxRunStatusEnum = builder.enumType('FluxRunStatus', {
  values: [...FLUX_RUN_STATUSES],
});
export const RunTriggerEnum = builder.enumType('RunTrigger', { values: [...RUN_TRIGGERS] });
export const SourceKindEnum = builder.enumType('SourceKind', { values: [...SOURCE_KINDS] });
export const CoverageTypeEnum = builder.enumType('CoverageType', { values: [...COVERAGE_TYPES] });
export const AiPolicyEnum = builder.enumType('AiPolicy', { values: [...AI_POLICIES] });
export const MediaTypeEnum = builder.enumType('MediaType', { values: [...MEDIA_TYPES] });
export const EventSourceRoleEnum = builder.enumType('EventSourceRole', {
  values: [...EVENT_SOURCE_ROLES],
});
export const RoleEnum = builder.enumType('Role', { values: [...ROLES] });
