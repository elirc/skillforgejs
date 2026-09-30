type LoginForm = { email: string; password: string };

export function disableSubmit(form: LoginForm, saving: boolean): boolean {
  return saving || form.email.length === 0 || form.password.length === 0;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "email": "a@b.com",
        "password": ""
      },
      false
    ],
    "expected": true
  }
];
}
