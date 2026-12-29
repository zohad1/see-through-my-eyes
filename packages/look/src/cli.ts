#!/usr/bin/env node
import { look, report } from './look.ts';
import { HELP, type Options, options } from './options.ts';

/** Exit codes: 0 is fine, 1 means text that cannot be read (with --strict), 2 is a mistake. */
async function main(args: string[]): Promise<number> {
  if (!args.length || args.includes('--help')) {
    console.log(HELP);
    return args.length ? 0 : 2;
  }
  let chosen: Options;
  try {
    chosen = options(args);
  } catch (error) {
    console.error(`${(error as Error).message}\n\n${HELP}`);
    return 2;
  }
  try {
    const result = await look(chosen);
    console.log(report(result, chosen));
    return chosen.isStrict && result.lost.length ? 1 : 0;
  } catch (error) {
    console.error((error as Error).message.split('\n')[0]);
    return 2;
  }
}

process.exitCode = await main(process.argv.slice(2));
