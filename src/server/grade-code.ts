import { SandboxCompileError, successfulTypeCheck, type SandboxRequest, type SandboxResponse } from "@/lib/sandbox/shared";

// Server actions also participate in page loading. Load a compiler/runtime only
// when that language is actually submitted, instead of initializing every host.
export async function gradeCode(request: SandboxRequest, language: string): Promise<SandboxResponse> {
  if (request.code.length > 50_000) throw new Error("Submission is too long.");
  if (language === "react") {
    const { runReactInNode } = await import("../../scripts/lib/react-runner");
    return runReactInNode(request);
  }
  if (language === "csharp") {
    const { runCsharp } = await import("@/lib/sandbox/dotnet-host");
    const result = await runCsharp(request);
    if (result.compileErrors?.length) throw new SandboxCompileError(result.compileErrors);
    return result;
  }
  if (language === "sql") {
    const { runSqlInNode } = await import("../../scripts/lib/sql-runner");
    return runSqlInNode(request);
  }
  if (language === "typescript") {
    const { compileTypeScript } = await import("@/lib/sandbox/typescript-compiler");
    const compiled = compileTypeScript(request.code + (request.typeChecks ? `\n${request.typeChecks}` : ""));
    if (compiled.diagnostics.length) throw new SandboxCompileError(compiled.diagnostics);
    if (request.typeChecks) return successfulTypeCheck();
    request = { ...request, code: compiled.code };
  }
  const { runCodeInNodeWorker } = await import("@/lib/sandbox/node-runner");
  return runCodeInNodeWorker(request);
}
