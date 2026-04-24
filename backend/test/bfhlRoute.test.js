import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("GET /health endpoints", () => {
  it("returns service metadata for /", async () => {
    const app = createApp();
    const response = await request(app).get("/");

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      status: "ok",
      service: "bfhl-backend",
      endpoints: {
        health: "/health",
        render_cron: "/health/render-cron",
        bfhl: "POST /bfhl"
      }
    });
  });

  it("returns healthy status for /health", async () => {
    const app = createApp();
    const response = await request(app).get("/health");

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      status: "ok",
      service: "bfhl-backend"
    });
  });

  it("returns healthy status for render cron endpoint", async () => {
    const app = createApp();
    const response = await request(app).get("/health/render-cron");

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      status: "ok",
      service: "bfhl-backend"
    });
  });
});

describe("POST /bfhl", () => {
  it("handles the full challenge sample input and returns the expected payload shape", async () => {
    process.env.BFHL_USER_ID = "johndoe_17091999";
    process.env.BFHL_EMAIL_ID = "john.doe@college.edu";
    process.env.BFHL_COLLEGE_ROLL_NUMBER = "21CS1001";

    const app = createApp();
    const response = await request(app).post("/bfhl").send({
      data: [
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
      ]
    });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      user_id: "johndoe_17091999",
      email_id: "john.doe@college.edu",
      college_roll_number: "21CS1001",
      hierarchies: [
        {
          root: "A",
          tree: {
            A: {
              B: { D: {} },
              C: { E: { F: {} } }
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
              Q: { R: {} }
            }
          },
          depth: 3
        },
        {
          root: "G",
          tree: {
            G: { H: {}, I: {} }
          },
          depth: 2
        }
      ],
      invalid_entries: ["hello", "1->2", "A->"],
      duplicate_edges: ["G->H"],
      summary: {
        total_trees: 3,
        total_cycles: 1,
        largest_tree_root: "A"
      }
    });
  });

  it("returns computed payload with configured identity", async () => {
    process.env.BFHL_USER_ID = "johndoe_17091999";
    process.env.BFHL_EMAIL_ID = "john.doe@college.edu";
    process.env.BFHL_COLLEGE_ROLL_NUMBER = "21CS1001";

    const app = createApp();
    const response = await request(app)
      .post("/bfhl")
      .send({
        data: ["A->B", "A->C", "B->D", "A->B", "A->", "B->C"]
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.user_id, "johndoe_17091999");
    assert.equal(response.body.email_id, "john.doe@college.edu");
    assert.equal(response.body.college_roll_number, "21CS1001");
    assert.deepEqual(response.body.invalid_entries, ["A->"]);
    assert.deepEqual(response.body.duplicate_edges, ["A->B"]);
    assert.deepEqual(response.body.summary, {
      total_trees: 1,
      total_cycles: 0,
      largest_tree_root: "A"
    });
  });

  it("returns validation error for bad payload", async () => {
    const app = createApp();
    const response = await request(app).post("/bfhl").send({ data: "A->B" });

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, {
      error: "Request body must contain a 'data' array."
    });
  });
});

