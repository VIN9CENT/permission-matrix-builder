export class ConfigError extends Error {
  public readonly issues: string[];

  constructor(issues: string[]) {
    const message = [
      `Invalid permission matrix (${issues.length} problem${issues.length > 1 ? "s" : ""} found):`,
      ...issues.map((issue, i) => `  ${i + 1}. ${issue}`),
    ].join("\n");

    super(message);
    this.name = "ConfigError";
    this.issues = issues;
  }
}