import { EnvironmentNotSetException } from "./errors";

export class Environment {
  static getOrThrow(variable: string) {
    const value = import.meta.env[variable];

    if (!value) {
      throw new EnvironmentNotSetException(variable);
    }

    return value;
  }
}
