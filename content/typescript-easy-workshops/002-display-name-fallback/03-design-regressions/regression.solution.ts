type Profile = { firstName?: string; lastName?: string; username: string };

export function displayNameFallback(profile: Profile): string {
  if (profile.firstName && profile.lastName) return `${profile.firstName} ${profile.lastName}`;
  return profile.username;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "firstName": "Ada",
        "username": "ada"
      }
    ],
    "expected": "ada"
  }
];
}
