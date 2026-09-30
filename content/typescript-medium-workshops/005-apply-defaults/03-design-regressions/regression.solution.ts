type Config = { retries: number; timeout: number; verbose: boolean };

export function applyDefaults(defaults: Config, userConfig: Partial<Config>): Config {
  return { ...defaults, ...userConfig };
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "retries": 3,
        "timeout": 1000,
        "verbose": false
      },
      {
        "timeout": 2000
      }
    ],
    "expected": {
      "retries": 3,
      "timeout": 2000,
      "verbose": false
    }
  }
];
}
