import { EventSchemas, Inngest } from 'inngest';
import type { RunTrigger } from '@ligne-claire/domain';

type Events = {
  'flux/run.requested': { data: { fluxId: string; trigger: RunTrigger } };
};

/** The aggregator's Inngest client (durable orchestration + cron + event bus). */
export const inngest = new Inngest({
  id: 'ligne-claire-aggregator',
  schemas: new EventSchemas().fromRecord<Events>(),
});
