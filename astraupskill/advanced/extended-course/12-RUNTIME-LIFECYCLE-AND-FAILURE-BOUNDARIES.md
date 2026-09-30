# 12 - Diagnose runtime startup, execution, and cleanup separately

A correct program can fail to produce a result because its runtime never started. An incorrect program can compile and run normally while failing a test. A runaway program can require terminating its host. These outcomes need different evidence and different recovery. Read [browser dispatch](../../../src/lib/sandbox/run-code.ts), [browser workers](../../../src/lib/sandbox/client-runner.ts), [Node workers](../../../src/lib/sandbox/node-runner.ts), [the .NET host](../../../src/lib/sandbox/dotnet-host.ts), and [server grading](../../../src/server/grade-code.ts). This chapter describes their current control flow; it does not certify a hostile-code security boundary.

## Dispatch selects more than a language label

The browser dispatcher routes React to a frame runner, SQL to its worker path, C# through a server API, and TypeScript through compilation before worker execution. When TypeScript typeChecks are present and compilation succeeds, it returns the compile-time contract result instead of executing runtime tests. JavaScript reaches the browser worker. The server grader has corresponding but separate dispatch, including Node-side React and SQL runners.

A runtime label therefore determines which infrastructure can fail. A C# exercise depends on the server route and a built .NET host. A TypeScript exercise can fail during compilation before JavaScript execution. A React preview adds a rendering context. A report that says the sandbox failed should name the selected path and the last established boundary. Otherwise the next engineer cannot tell whether to inspect compilation, worker startup, execution, or transport.

Do not infer that every runtime enforces identical limits merely because they share SandboxRequest and SandboxResponse. Shared data shapes allow common UI handling; resource policies live in their implementations. When adding a new runtime, write down its initialization signal, request framing, result format, timeout policy, cleanup behavior, and trust assumptions before connecting it to the generic editor.

## Worker startup has its own budget

The Node worker runner defaults to a two-second execution budget and a thirty-second spawn budget. The execution timer starts after the worker reports online. The browser runner similarly waits for a ready message before starting its execution budget. This prevents a cold worker startup from consuming all the time intended for learner code. It does not mean compilation and initialization are free; they have their own waiting and failure paths.

A useful timeline marks request creation, worker construction, readiness, execution start, result, and termination. If readiness never arrives, the error is a startup failure. If readiness arrives and code never completes, the execution deadline is relevant. If the worker reports an exception, the result path can reject before either deadline. These events should appear separately in proposed diagnostics even when the interface presents a concise message.

The code clears timers and terminates workers when a result or error settles the operation. When evaluating rare event races, inspect every terminal path rather than assuming one shared helper covers all of them. For example, timeout callbacks and message callbacks can be structurally different. A proposed lifecycle test can inject a late readiness or result event and check that no new long-lived timer remains. That is an investigation design, not a claim that this chapter has exhaustively proven all event interleavings.

## The C# host is deliberately warm and serialized

The .NET host manages a long-lived process because cold compiler startup is expensive. It sends and receives one JSON object per line. Requests are serialized through a promise queue, and a failed request is caught for the queue's continuation so that later work does not remain permanently chained behind a rejection. A pending request has its own timer and resolve/reject functions.

The current constants separate a two-second learner execution budget, a twenty-second request backstop, a ninety-second startup budget, and recycling after two hundred runs. The host file locates the built DLL relative to process.cwd under tools/csharp-runner/bin/Release/net10.0. Starting the application from an unexpected directory can therefore affect artifact discovery. A missing DLL produces a specific unavailable error directing the developer to the build command.

These limits answer different questions. The execution budget is sent to the runner. The request backstop protects the parent when no response arrives. The startup deadline covers the readiness phase. Recycling bounds repeated use of collectible contexts. Increasing one constant is not an automatic fix for a failure governed by another. Record which phase timed out before proposing a change.

## Process termination is part of recovery

The host comments explicitly state that learner C# code runs with full trust inside that process and that .NET cannot simply abort a runaway thread. The design uses process exit and a parent backstop instead. That is an important trust boundary: local educational execution should not be described as safe isolation for arbitrary untrusted remote code. A public multi-user execution service would need a different threat model and containment design.

When the child closes, disposal rejects any pending request and a startup promise if one exists, closes the reader, removes child listeners, kills the child if needed, and resets host state. The code listens to close rather than only exit because a final response may still be delivered through the output stream. A proposed regression should distinguish a legitimate final timeout response followed by exit from a crash before any response.

Development module reloads can otherwise create orphaned processes. The implementation stores the host globally outside production and registers an exit hook once. This is resource lifecycle behavior, not learner grading logic, but it directly affects whether repeated editing sessions remain usable. A test that checks only one successful compilation will miss process accumulation or a queue stuck after startup failure.

## Separate four result categories

Compile diagnostics indicate that the submission never reached normal execution in that branch. A returned failed test means execution produced behavior that did not satisfy the expected result. A timeout means the operation exceeded a particular phase budget. An infrastructure failure means a usable grade may not have been produced at all. These categories should guide both retry advice and stored learning history.

For example, asking the learner to fix a compiler error is appropriate when diagnostics identify a syntax or type issue. Asking them to rerun the same correct code after a missing host artifact does not solve the environment problem. A failed expected-value assertion invites reasoning about the program's contract. A timeout invites investigation of termination and resource use. A single generic failure message hides those distinctions.

## A proposed terminal-event matrix

A lifecycle test can be designed without executing a hostile program by supplying controlled worker or process events at the boundary. Enumerate ready then success, ready then error, no ready before startup deadline, ready then no result before execution deadline, and error before ready. For each sequence, record which timer should be active, whether the promise has settled, and which owned resource must be terminated. This matrix tests coordination rather than a particular learner algorithm.

Add a late-event case only after defining the expected terminal state. A success message arriving after a timeout should not create a second user-visible outcome. JavaScript promises ignore a second settlement, but timers, listeners, and processes can still remain alive if cleanup is incomplete. Therefore observing only the returned promise is not sufficient evidence of resource cleanup. The proposed fixture should also inspect termination calls and outstanding timers under the chosen test framework.

For the C# queue, use two sequential request identities in the model. Let request A fail during startup and verify that request B is still allowed to attempt initialization. Then let A receive a structured timeout response followed by process close and verify that the response is not mislabeled as an unrelated crash merely because close occurs soon afterward. These are hypotheses to test against the host's event ordering, not claims that a hand-drawn matrix proves the process behavior.

Keep the model's limits explicit. A fake process does not establish operating-system kill semantics, .NET thread behavior, or output buffering under load. It can nevertheless catch a missing promise rejection or a queue left permanently pending. Use that small evidence to guide a later bounded integration experiment, with a known-owned host process and a clear shutdown condition.

## Independent practice

Exercise EC12-A, phase timeline, is worth six points. Draw separate browser-worker and C#-host timelines. Locate startup, execution, response, and cleanup deadlines. State which observation distinguishes a never-ready worker from code that runs indefinitely after readiness.

Exercise EC12-B, recovery sequence, is worth six points. Specify a proposed two-request test where the first host request fails during startup and the second can attempt a fresh start. Include pending-promise settlement and process ownership. Explain why only checking the first error is insufficient.

Exercise EC12-C, evidence language, is worth eight points. Write accurate user and developer messages for compile failure, failing test, execution timeout, and missing C# artifact. Include the project working-directory assumption and explicitly avoid claiming that the local host provides a complete security sandbox.

Continue with [authoring executable content](13-AUTHORING-CONTRACTS-AND-COUNTEREXAMPLES.md). Consult [the separate solutions](SOLUTIONS-11-20.md) after recording which runtime observations your proposed tests would actually establish.
