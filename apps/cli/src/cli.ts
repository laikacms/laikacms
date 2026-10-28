#!/usr/bin/env node
import { NodeRuntime, NodeServices } from '@effect/platform-node';
import * as Effect from 'effect/Effect';
import { Command } from 'effect/unstable/cli';

import packageJson from '../package.json' with { type: 'json' };
import { makeCreateCommand, makeGenerateCommand } from './commands.js';

// Two commands: `laika create` scaffolds a Laika CMS app from a starter, and
// `laika generate` turns the Decap config into a typed TypeScript module.
// Generic content tooling (local storage server, migrations, backend drivers)
// lives in Contentia's CLI: `npx @contentia/cli`.
const command = Command.make('laikacli').pipe(
  Command.withDescription('The Laika CMS CLI.'),
  Command.withSubcommands([makeCreateCommand(), makeGenerateCommand('generate', 'laika')]),
);

const program = Command.run(command, { version: packageJson.version }).pipe(
  Effect.provide(NodeServices.layer),
);

NodeRuntime.runMain(program);
