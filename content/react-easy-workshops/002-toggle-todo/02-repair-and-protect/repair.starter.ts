type Todo = { id: string; text: string; completed: boolean };

export function toggleTodo(todos: Todo[], id: string): Todo[] {
  return todos.map((todo) => (todo.id === id ? todo : { ...todo, completed: !todo.completed }));
}
