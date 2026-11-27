/**
 * The page data that lives in `content/`, read once and typed once.
 *
 * `getEntry` is server-only, so it cannot be called from the React
 * components that consume this data. Loading it here — in a module those
 * components import — keeps the call on the server while leaving the component
 * tree untouched.
 *
 * `entry.data` is typed: the loaders describe the YAML they find and Astro
 * generates entry types from that description, so this file asserts the shape
 * against the component prop types rather than inventing it. Where the two
 * disagree, the cast is the place to look.
 */
import { getEntry } from 'astro:content';

import type { CodePanelProps } from '../components/CodePanel';
import type { CompareProps } from '../components/Compare';

export const heroCode: CodePanelProps = (await getEntry('heroCode', 'hero'))!.data as CodePanelProps;

export const compare: CompareProps = (await getEntry('compare', 'field'))!.data as CompareProps;
