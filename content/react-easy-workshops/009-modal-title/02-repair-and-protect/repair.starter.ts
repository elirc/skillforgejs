type ModalMode = "create" | "edit";

export function modalTitle(mode: ModalMode): string {
  return mode === "create" ? "Edit item" : "Create item";
}
