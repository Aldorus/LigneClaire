/**
 * `core` service — HTTP entry point (product GraphQL API).
 * See "Technical architecture" §6.
 */
import { createServer } from 'node:http';
import { initTelemetry } from '@ligne-claire/telemetry';
import { yoga } from './server.js';

initTelemetry('core');

const port = Number(process.env.CORE_PORT ?? 4000);

const server = createServer(yoga);
server.listen(port, () => {
  console.log(`[core] GraphQL ready at http://localhost:${port}/graphql`);
});
