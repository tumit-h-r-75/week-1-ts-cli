import { err, ok, type Result } from './result.js';

export interface PackageSpec {
  name: string;
  /** undefined means "latest" */
  version?: string;
}

// lowercase, optional @scope/, no spaces (simplified npm naming rules)
const NAME = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;
const VERSION = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

/** "zod", "zod@3.23.8", "@nestjs/core", "@nestjs/core@11.0.0" */
export function parseSpec(input: string): Result<PackageSpec> {
  const at = input.lastIndexOf('@');
  const hasVersion = at > 0; // index 0 is the @ of a scope
  const name = hasVersion ? input.slice(0, at) : input;
  const version = hasVersion ? input.slice(at + 1) : undefined;

  if (!NAME.test(name)) {
    return err(`"${input}" is not a valid npm package name`);
  }
  if (version === undefined) return ok({ name });
  if (!VERSION.test(version)) {
    return err(`"${version}" is not an exact version like 1.2.3`);
  }
  return ok({ name, version });
}
