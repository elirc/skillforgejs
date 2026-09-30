type Employee = { salary: number };

export function employeeTotalSalary(items: Employee[]): number {
  return items.reduce((total, item) => total + item.salary, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "salary": 10
        },
        {
          "salary": 15
        }
      ]
    ],
    "expected": 25
  }
];
}
