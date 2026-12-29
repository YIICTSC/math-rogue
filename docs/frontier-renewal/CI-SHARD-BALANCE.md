# Frontier regression shard balance (W60)

## Measured baseline

The change only repartitions existing regression commands in
`.github/workflows/frontier-quarter-check.yml`. It does not change game code,
test code, asset inputs, assertions, timeouts or release policy.

The following observations come from GitHub Actions job logs for the completed,
successful [run 52594622134](https://github.com/YIICTSC/math-rogue/actions/runs/52594622134).
Job elapsed time is first runner timestamp to cleanup timestamp; group durations
are differences between each command's timestamped `##[group]` and
`##[endgroup]`, rounded to seconds. They exclude queue time and are not
hardware-normalized benchmark results.

| Job (GitHub ID) | Runner elapsed | Sum of measured regression command groups |
| --- | ---: | ---: |
| town-and-world (162744646522) | 20m05s | 833s |
| town-world-systems (162744646632) | 18m21s | 861s |
| combat (162744646507) | 18m17s | 724s (ordinary node groups; additional TEMPER_PROOF group retained) |
| town-play-style-journeys (162744646520) | 16m19s | 617s |
| town-world-journeys (162744646494) | 14m36s | 625s |
| building (162744646521) | 14m23s | 565s |
| town-world-equipment (162744646473) | 13m49s | 488s |
| build (162744646060) | 12m00s | separate build steps |
| island (162744646659) | 12m04s | 442s |
| island-lifecycle (162744646454) | 5m29s | 30s |

The W54/W55 [run 52607709429](https://github.com/YIICTSC/math-rogue/actions/runs/52607709429)
provides a more recent, incomplete sample. It had the known city-label
expectation failure repaired by W59 and concurrent-run cancellation, so it
must **not** be treated as a successful full-suite timing:

- town-and-world (162789635073) completed 755s of command groups before
  cancellation, including new commerce-lifetime 100s and fresh-town 194s.
- town-world-systems (162789635132) completed 780s before cancellation;
  its initial nine commands alone took 583s. Tourism journey rose to 164s,
  civic-service journey 128s, specimen journey 108s.
- town-world-journeys (162789635137) completed 753s of command groups,
  including physical services/lesson/mobile 25/31/34s and furniture
  orientations 116s. The city-label failure terminated that specific command
  after 5s; this is not a representative time for the repaired W59 version.

## Partition

Keep the original matrix entry for the contiguous first segment and add
one runner for its contiguous remainder. Adjacent model/real journey pairs
remain together where they existed. Each new runner performs precisely the
same full checkout, fixed lockfile installation, Chromium installation and
verified WebP generation before its own regression commands; no script
consumes generated state from another moved script. Scripts use repository
inputs, their own test fixtures, browser sessions/servers and optional
screenshot output, not the previous script's save or process. The split does
not parallelize two commands within a single runner.

| Existing suite → added suite | Commands (current base → left + right) | First command in new suite | Successful historical left/right regression seconds |
| --- | ---: | --- | ---: |
| town-and-world → town-world-living | 27 → 6 + 21 | facility-economy | 376 / 457 |
| town-world-systems → town-world-travel | 31 → 9 + 22 | town-tourism | 387 / 474 |
| town-world-journeys → town-world-local-journeys | 22 → 11 + 11 | market-guests | 269 / 356 |

The more recent partial run measured the onboarding/commerce first segment at
479s; the living remainder was canceled after 276s of groups. It measured
the systems first segment at 583s and the travel remainder was canceled after
197s. The city first and local-journey second segments measured 337 and 416s
respectively (the first includes the early failed label command). W56–W59
commands and newly strengthened city tests are kept, but they were not all
present in those completed historical timings. They must be timed on the
next formal run, not assigned fictitious timings.

Only 3 extra runners are introduced: 11 → 14 regression matrix entries,
14 → 17 total jobs including artwork, build and aggregate check, at most
16 of these jobs runnable concurrently before the aggregate. Actual start
times depend on available GitHub runners and other repository workflows.
No paid runners, increased timeout, cancellation behavior, or new workflow
trigger is requested. The resource cost is repeated preparation on 3 more
runners, estimated at roughly 14 runner-minutes using each old split
job's elapsed-minus-measured-regression difference (372 + 240 + 251s).
This is a trade of aggregate preparation work for shorter critical-path
latency, not a claim of reduced total compute.

For the completed older sample, the former 20m05s town-and-world bottleneck
would have yielded to the unchanged 18m17s combat suite if runner availability
and all preparation/test durations had been the same. That is an indicative
~1m48s floor improvement in that historical workload, not a guarantee.
With the additional newer suites the separation also prevents growth of
all town simulations on the same critical path. Combat and play-style
suites remain the next timing candidates, but this change intentionally
does not add more than three runners.

## Safety and structural verification

On exact parent base `0e442fa11eb0c39a69aa83fcb0cc7cffc5768fde`:

- YAML parsed old and new with PyYAML BaseLoader (retaining the literal
  Actions `on` key).
- Compared the entire ordered command sequences for unaffected suites, and
  compared each split parent's original sequence to the concatenated left
  plus right sequences including group labels, arguments, and environment
  prefixes; matched exactly.
- Compared the whole regression command **multiset** across the workflow:
  **193 → 193 distinct invocations**, including environment-qualified guesthouse
  variants, TEMPER_PROOF and FRONTIER_PERF_PAIRS=12. No command disappeared
  or was added. Matrix entries exactly match one conditional regression
  step each.
- Common prep steps, `on`, paths/branch, permissions, concurrency, fail-fast,
  timeout, artwork, build and aggregate job definitions are byte-equivalent
  in the parsed configuration. `check` still runs with `always()`, depends
  on the matrix job and requires a successful matrix result; no failed or
  canceled shard can make it pass.
- All 14 Bash bodies passed `bash -n`. An isolated stub executable ran each
  unchanged real wrapper twice: all-success and first-command-failure with
  exit 23. Across 28 wrapper executions all original ordered invocations
  were attempted exactly, proven-WebP reuse and performance/tempering flags
  preserved; failures produced the original per-command annotation, summary,
  and exit 1 without skipping later commands.

The stub is a structural check only, not real gameplay or a substitute for
the formal browser suite. The parent should submit this workflow revision
through the existing release branch, verify all 17 formal jobs including
aggregate, compare runner timings with the measured baseline and leave
main unchanged until the normal release criteria pass.
