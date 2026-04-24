import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BadRequestError, processHierarchyInput } from "../src/services/bfhlProcessor.js";

describe("processHierarchyInput", () => {
  it("matches the challenge sample behavior", () => {
    const input = [
      "A->B",
      "A->C",
      "B->D",
      "C->E",
      "E->F",
      "X->Y",
      "Y->Z",
      "Z->X",
      "P->Q",
      "Q->R",
      "G->H",
      "G->H",
      "G->I",
      "hello",
      "1->2",
      "A->"
    ];

    const result = processHierarchyInput(input);

    assert.deepEqual(result.invalid_entries, ["hello", "1->2", "A->"]);
    assert.deepEqual(result.duplicate_edges, ["G->H"]);
    assert.deepEqual(result.summary, {
      total_trees: 3,
      total_cycles: 1,
      largest_tree_root: "A"
    });
    assert.deepEqual(result.hierarchies, [
      {
        root: "A",
        tree: {
          A: {
            B: { D: {} },
            C: {
              E: { F: {} }
            }
          }
        },
        depth: 4
      },
      {
        root: "X",
        tree: {},
        has_cycle: true
      },
      {
        root: "P",
        tree: {
          P: {
            Q: {
              R: {}
            }
          }
        },
        depth: 3
      },
      {
        root: "G",
        tree: {
          G: {
            H: {},
            I: {}
          }
        },
        depth: 2
      }
    ]);
  });

  it("trims whitespace, deduplicates repeated duplicates once, and invalidates self loops", () => {
    const result = processHierarchyInput([
      " A->B ",
      "A->B",
      "A->B",
      "B->C",
      "C->C",
      "",
      "A-B"
    ]);

    assert.deepEqual(result.duplicate_edges, ["A->B"]);
    assert.deepEqual(result.invalid_entries, ["C->C", "", "A-B"]);
    assert.equal(result.hierarchies.length, 1);
    assert.deepEqual(result.hierarchies[0], {
      root: "A",
      tree: {
        A: {
          B: {
            C: {}
          }
        }
      },
      depth: 3
    });
  });

  it("enforces first-parent-wins for multi-parent children", () => {
    const result = processHierarchyInput(["A->D", "B->D", "D->E"]);
    assert.deepEqual(result.hierarchies, [
      {
        root: "A",
        tree: {
          A: {
            D: {
              E: {}
            }
          }
        },
        depth: 3
      }
    ]);
  });

  it("uses lexicographically smallest node as root for pure cycles", () => {
    const result = processHierarchyInput(["Z->Y", "Y->X", "X->Z"]);
    assert.deepEqual(result.hierarchies, [
      {
        root: "X",
        tree: {},
        has_cycle: true
      }
    ]);
  });

  it("applies lexicographic tiebreak for largest_tree_root on same depth", () => {
    const result = processHierarchyInput(["B->C", "A->D"]);
    assert.deepEqual(result.summary, {
      total_trees: 2,
      total_cycles: 0,
      largest_tree_root: "A"
    });
  });

  it("throws for invalid request payload shape", () => {
    assert.throws(
      () => processHierarchyInput("A->B"),
      (error) =>
        error instanceof BadRequestError &&
        error.message === "Request body must contain a 'data' array."
    );
  });
});

