# LeetCode Algorithm — Research Requests

Requests are appended here by `topic-analyst` using the `source-research` skill format
(`## RR-###`, `status`, `requested_by`, `subtopic`, `need`, `resolution`).
`topic-researcher` handles them oldest first and only changes their status — requests are never deleted.

## RR-001
status: done
requested_by: topic-analyst
subtopic: ST18 Pre-submit check
need: "A-rated source for the ranges of int and long long (int is 32 bits on MSVC/GCC/Clang desktop targets, max 2147483647; long long at least 64 bits) and for std::numeric_limits. S031/S032 give the overflow rules but not the widths. Not blocking: lessons print numeric_limits<int>::max() in a tested program."
resolution: "S036, S037"

## RR-002
status: done
requested_by: topic-analyst
subtopic: ST11 Graph traversal and shortest paths
need: "Source for the minimax (bottleneck) path variant of Dijkstra, where path cost is the maximum cell or edge and not the sum; S009 covers sums only. Tested by one final-exam question. Not blocking: its model answer is fully supported by binary search on the answer + BFS (S003, S009); DSU and the Dijkstra variant are accepted with reasoning."
resolution: "S038 (S009 for the sum version)"

## RR-003
status: done
requested_by: topic-analyst
subtopic: ST15 Dynamic programming
need: "Source for interval DP (dp[l][r], choose the last or split element, O(N^3)), e.g. matrix-chain multiplication. S013, S015 and S016 cover prefix and 1-D tables only. Tested by one final-exam question. Not blocking: the question gives the 'last one' idea as a hint in its text and asks for reasoning."
resolution: "S039 (last-element variant is our remark, labelled)"
