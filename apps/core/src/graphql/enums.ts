import { EVENT_CATEGORIES, EVENT_SOURCE_ROLES, MEDIA_TYPES } from '@ligne-claire/domain';
import { builder } from './builder.js';

export const MediaTypeEnum = builder.enumType('MediaType', { values: [...MEDIA_TYPES] });
export const EventSourceRoleEnum = builder.enumType('EventSourceRole', {
  values: [...EVENT_SOURCE_ROLES],
});
export const EventCategoryEnum = builder.enumType('EventCategory', {
  values: [...EVENT_CATEGORIES],
});
