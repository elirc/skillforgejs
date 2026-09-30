type Todo = { id: string; text: string; completed: boolean };

export function toggleTodo(todos: Todo[], id: string): Todo[] {
  return todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "id": "1",
          "text": "Ship",
          "completed": false
        },
        {
          "id": "2",
          "text": "Rest",
          "completed": true
        }
      ],
      "1"
    ],
    "expected": [
      {
        "id": "1",
        "text": "Ship",
        "completed": true
      },
      {
        "id": "2",
        "text": "Rest",
        "completed": true
      }
    ]
  }
];
}
