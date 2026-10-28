import path from 'node:path';

import * as Effect from 'effect/Effect';
import { Command, Flag, Prompt } from 'effect/unstable/cli';

import { bootstrapApplication, type PackageManager, STARTERS } from './bootstrap.js';
import { cmsAdapters, DEFAULT_CMS_ADAPTER, findCmsAdapter } from './cms/registry.js';
import type { CmsAdapter, CmsConfigCodegen, CmsSelection } from './cms/types.js';
import { watchFile } from './watch.js';

const createDirectory = Flag.directory('directory').pipe(
  Flag.withAlias('d'),
  Flag.withDescription('Directory to create (default: ./my-laika-app, wizard asks)'),
  Flag.optional,
);
const createStarter = Flag.string('starter').pipe(
  Flag.withDescription(`Starter template (default: ${STARTERS[0]})`),
  Flag.optional,
);
const createName = Flag.string('name').pipe(
  Flag.withDescription('package.json name (default: directory name)'),
  Flag.optional,
);
const createTitle = Flag.string('title').pipe(
  Flag.withDescription('Starter site title (default: My Blog, wizard asks)'),
  Flag.optional,
);
const createPackageManager = Flag.string('package-manager').pipe(
  Flag.withDescription(
    'Package manager used to install dependencies: pnpm, npm, yarn, or bun (default: pnpm, wizard asks)',
  ),
  Flag.optional,
);
const createSkipInstall = Flag.boolean('skip-install').pipe(
  Flag.withDescription('Create the application without installing dependencies'),
  Flag.withDefault(false),
);
const cmsFlagDescription = (purpose: string) =>
  `${purpose} (default: ${DEFAULT_CMS_ADAPTER.name}). One of: ${cmsAdapters.map(a => a.name).join(', ')}`;
const createCms = Flag.string('cms').pipe(
  Flag.withDescription(
    cmsFlagDescription(
      'CMS to scaffold — the admin UI the app ships with; the wizard asks once there is more than one',
    ),
  ),
  Flag.optional,
);
const listFlag = (name: string, description: string) =>
  Flag.string(name).pipe(Flag.withDescription(description), Flag.optional);
// Catalogs are per-CMS, so the names listed here are the default CMS's.
const createBackends = listFlag(
  'backends',
  `Comma-separated CMS backends to register (default: ${
    DEFAULT_CMS_ADAPTER.defaultSelection.backends.join(',')
  }; wizard asks). For ${DEFAULT_CMS_ADAPTER.name}, one of: ${
    DEFAULT_CMS_ADAPTER.backends.map(b => b.name).join(', ')
  }`,
);
const createWidgets = listFlag(
  'widgets',
  `Comma-separated widgets to register (default: ${
    DEFAULT_CMS_ADAPTER.defaultSelection.widgets.join(',')
  }; wizard asks)`,
);
const createLocales = listFlag(
  'locales',
  'Comma-separated extra admin UI locales to register (default: none — `en` is built in; wizard asks)',
);
const createYes = Flag.boolean('yes').pipe(
  Flag.withAlias('y'),
  Flag.withDescription('Accept all defaults and skip the wizard prompts'),
  Flag.withDefault(false),
);

type Optional<A> = { _tag: 'Some', value: A } | { _tag: 'None' };

const parseList = (raw: string): string[] => raw.split(',').map(s => s.trim()).filter(s => s.length > 0);

/**
 * Resolve one wizard answer: an explicit flag always wins; otherwise prompt
 * when interactive, or fall back to the default.
 */
const resolve = <A>(
  flag: Optional<A>,
  interactive: boolean,
  prompt: Prompt.Prompt<A>,
  fallback: A,
) => flag._tag === 'Some' ? Effect.succeed(flag.value) : interactive ? prompt : Effect.succeed(fallback);

export const makeCreateCommand = (name = 'create', binName = 'laika') =>
  Command.make(
    name,
    {
      directory: createDirectory,
      starter: createStarter,
      packageName: createName,
      title: createTitle,
      packageManager: createPackageManager,
      skipInstall: createSkipInstall,
      cms: createCms,
      backends: createBackends,
      widgets: createWidgets,
      locales: createLocales,
      yes: createYes,
    },
    flags =>
      Effect.gen(function*() {
        // The wizard is the default path: prompts fill in whatever flags left
        // out, so `laika create` alone walks through every choice. `--yes` (or
        // no TTY) keeps it scriptable.
        const interactive = !flags.yes && process.stdin.isTTY === true && process.stdout.isTTY === true;

        const starter = yield* resolve(
          flags.starter,
          interactive && STARTERS.length > 1,
          Prompt.select<string>({
            message: 'Which starter?',
            choices: STARTERS.map(s => ({ title: s, value: s })),
          }),
          STARTERS[0],
        );
        const directory = yield* resolve(
          flags.directory,
          interactive,
          Prompt.text({ message: 'Where should the app be created?', default: './my-laika-app' }),
          './my-laika-app',
        );
        const title = yield* resolve(
          flags.title,
          interactive,
          Prompt.text({ message: 'Site title?', default: 'My Blog' }),
          'My Blog',
        );
        const packageManager = yield* resolve(
          flags.packageManager,
          interactive,
          Prompt.select<string>({
            message: 'Package manager?',
            choices: (['pnpm', 'npm', 'yarn', 'bun'] as const).map(pm => ({ title: pm, value: pm })),
          }),
          'pnpm',
        );
        if (!['pnpm', 'npm', 'yarn', 'bun'].includes(packageManager)) {
          return yield* Effect.fail(new Error(`${binName} create: unsupported package manager "${packageManager}"`));
        }

        // Which CMS the app ships with. The question is skipped while the
        // registry holds a single adapter, exactly like the starter question
        // above — `--cms` still selects one either way.
        const cmsName = yield* resolve(
          flags.cms,
          interactive && cmsAdapters.length > 1,
          Prompt.select<string>({
            message: 'Which CMS?',
            choices: cmsAdapters.map(a => ({ title: a.title, value: a.name, description: a.description })),
          }),
          DEFAULT_CMS_ADAPTER.name,
        );
        const adapter = findCmsAdapter(cmsName);
        if (!adapter) {
          return yield* Effect.fail(
            new Error(
              `${binName} create: unknown CMS "${cmsName}". Available: ${cmsAdapters.map(a => a.name).join(', ')}`,
            ),
          );
        }
        const defaults = adapter.defaultSelection;

        const resolveList = (
          flag: Optional<string>,
          ask: boolean,
          prompt: Prompt.Prompt<Array<string>>,
          fallback: readonly string[],
        ) =>
          flag._tag === 'Some'
            ? Effect.succeed(parseList(flag.value))
            : ask
            ? prompt
            : Effect.succeed([...fallback]);

        // Catalogs belong to the adapter, so a CMS without (say) selectable
        // locales is never asked about them and keeps its own default.
        const backends = yield* resolveList(
          flags.backends,
          interactive && adapter.backends.length > 0,
          Prompt.multiSelect<string>({
            message: `${adapter.title} backends to register (space toggles, enter confirms)`,
            choices: adapter.backends.map(b => ({
              title: b.name,
              value: b.name,
              description: b.description,
              selected: defaults.backends.includes(b.name),
            })),
            min: 1,
          }),
          defaults.backends,
        );
        const widgets = yield* resolveList(
          flags.widgets,
          interactive && adapter.widgets.length > 0,
          Prompt.multiSelect<string>({
            message: 'Widgets to register',
            choices: adapter.widgets.map(w => ({
              title: w.name,
              value: w.name,
              description: w.description,
              selected: defaults.widgets.includes(w.name),
            })),
          }),
          defaults.widgets,
        );
        const locales = yield* resolveList(
          flags.locales,
          interactive && adapter.locales.length > 0,
          Prompt.multiSelect<string>({
            message: 'Extra admin UI locales (`en` is built in)',
            choices: adapter.locales.map(l => ({ title: l, value: l })),
          }),
          defaults.locales,
        );
        // Codecs have no wizard question yet; the adapter's default stands.
        const cms: CmsSelection = { adapter: adapter.name, backends, widgets, codecs: defaults.codecs, locales };

        const result = yield* Effect.tryPromise({
          try: () =>
            bootstrapApplication({
              directory,
              starter,
              ...(flags.packageName._tag === 'Some' ? { name: flags.packageName.value } : {}),
              title,
              packageManager: packageManager as PackageManager,
              install: !flags.skipInstall,
              cms,
            }),
          catch: error => error instanceof Error ? error : new Error(String(error)),
        });
        yield* Effect.logInfo(`${binName} create: created ${result.name} in ${result.directory}`);
        yield* Effect.logInfo(
          `${binName} create: src/cms.ts registers ${result.cms.adapter} backends [${
            result.cms.backends.join(', ')
          }], widgets [${result.cms.widgets.join(', ')}]`
            + (result.cms.locales.length > 0 ? `, locales [${result.cms.locales.join(', ')}]` : ''),
        );
        if (result.ignoredBuilds.length > 0) {
          yield* Effect.logWarning(
            `${binName} create: pnpm skipped the build scripts of ${
              result.ignoredBuilds.join(', ')
            } — run "pnpm approve-builds" in ${result.directory} to review and run them`,
          );
        }
      }),
  ).pipe(
    Command.withDescription(
      'Bootstrap a LaikaCMS application from a starter — an interactive wizard that also picks the CMS and its backends, widgets, and locales (use flags or --yes to skip prompts).',
    ),
  );

export const createCommand = makeCreateCommand();

// ---------------------------------------------------------------------------
// `generate` subcommand — codegen typed TS from the CMS's config file.
// The output is both a runtime value (the parsed config, frozen via `as const`)
// and the literal types TS infers from it — that's why this is `generate`
// rather than `types` (which would imply a types-only `.d.ts`).
// Which config format is read is the adapter's business: see `cms/registry.ts`.
// ---------------------------------------------------------------------------

const generateCms = Flag.string('cms').pipe(
  Flag.withDescription(cmsFlagDescription('CMS whose config format to read')),
  Flag.withDefault(DEFAULT_CMS_ADAPTER.name),
);

const generateInput = Flag.string('input').pipe(
  Flag.withAlias('i'),
  Flag.withDescription(
    'Path to the CMS config file (default: auto-discover, e.g. ./config.{yml,yaml} or ./src/config.{yml,yaml})',
  ),
  Flag.optional,
);

const generateOutput = Flag.string('output').pipe(
  Flag.withAlias('o'),
  Flag.withDescription(
    'Path to generated .ts (default: config.gen.ts next to the input)',
  ),
  Flag.optional,
);

const generateWatch = Flag.boolean('watch').pipe(
  Flag.withAlias('w'),
  Flag.withDescription('Regenerate whenever the input file changes'),
  Flag.withDefault(false),
);

const resolvePaths = (
  binName: string,
  config: CmsConfigCodegen,
  inputFlag: { _tag: 'Some', value: string } | { _tag: 'None' },
  outputFlag: { _tag: 'Some', value: string } | { _tag: 'None' },
): Effect.Effect<{ input: string, output: string }, Error> =>
  Effect.gen(function*() {
    let input: string;
    if (inputFlag._tag === 'Some') {
      input = path.resolve(inputFlag.value);
    } else {
      const found = yield* Effect.promise(() => config.discover(process.cwd()));
      if (!found.resolved) {
        yield* Effect.fail(
          new Error(
            `${binName} generate: no config file found. Searched:\n  ${
              found.searched.join('\n  ')
            }\nUse --input to point at one explicitly.`,
          ),
        );
        // unreachable, satisfy TS
        input = '';
      } else {
        input = found.resolved;
      }
    }
    const output = outputFlag._tag === 'Some'
      ? path.resolve(outputFlag.value)
      : config.defaultOutput(input);
    return { input, output };
  });

/** Resolve `--cms` to an adapter that actually has a config file to read. */
const resolveConfigCodegen = (
  binName: string,
  cmsName: string,
): Effect.Effect<CmsConfigCodegen, Error> => {
  const adapter: CmsAdapter | undefined = findCmsAdapter(cmsName);
  if (!adapter) {
    return Effect.fail(
      new Error(
        `${binName} generate: unknown CMS "${cmsName}". Available: ${cmsAdapters.map(a => a.name).join(', ')}`,
      ),
    );
  }
  if (!adapter.config) {
    return Effect.fail(
      new Error(`${binName} generate: ${adapter.title} has no config file to generate types from.`),
    );
  }
  return Effect.succeed(adapter.config);
};

export const makeGenerateCommand = (name = 'generate', binName = 'laika') =>
  Command.make(
    name,
    { cms: generateCms, input: generateInput, output: generateOutput, watch: generateWatch },
    ({ cms, input, output, watch }) =>
      Effect.gen(function*() {
        const config = yield* resolveConfigCodegen(binName, cms);
        const paths = yield* resolvePaths(binName, config, input, output);
        const result = yield* Effect.tryPromise({
          try: () => config.generate({ input: paths.input, output: paths.output }),
          catch: e => e instanceof Error ? e : new Error(String(e)),
        });
        yield* Effect.logInfo(
          `${binName} generate: wrote ${result.output} from ${result.input}`,
        );

        if (!watch) return;

        yield* Effect.logInfo(`${binName} generate: watching ${paths.input}`);
        // Block the command on a never-resolving callback; the watcher runs
        // regeneration on each file change as a side effect. Interruption (SIGINT)
        // fires the AbortSignal which we use to dispose the fs watcher cleanly.
        yield* Effect.callback<never, never>((_resume, signal) => {
          let busy = false;
          const dispose = watchFile(paths.input, () => {
            if (busy) return;
            busy = true;
            config.generate({ input: paths.input, output: paths.output })
              .then(({ output }) => console.log(`${binName} generate: wrote ${output}`))
              .catch((e: unknown) =>
                console.error(
                  `${binName} generate: ${e instanceof Error ? e.message : String(e)}`,
                )
              )
              .finally(() => {
                busy = false;
              });
          });
          signal.addEventListener('abort', () => dispose());
        });
      }),
  ).pipe(
    Command.withDescription(
      'Generate a typed TypeScript module from the CMS config file (Decap `config.yaml` by default).',
    ),
  );

export const generateCommand = makeGenerateCommand();
