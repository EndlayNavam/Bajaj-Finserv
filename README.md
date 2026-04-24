# BFHL Full-Stack System — Engineering Submission

I built this project as a production-minded implementation of the BFHL challenge, with clear API contracts, defensive input handling, and a frontend that makes verification fast for reviewers.

My focus was simple: **ship a reliable system, keep behavior predictable, and make the code easy for another engineer to extend.**

## 1. What this project demonstrates

- **Backend service quality:** structured validation, deterministic processing, and explicit error responses
- **Scalable design mindset:** stateless request processing, clean module boundaries, and deployable API/UI separation
- **Engineering discipline:** test coverage for core logic + route behavior, consistent contracts, and operational clarity

## 2. Tech stack

| Layer | Stack |
| --- | --- |
| Frontend | Next.js 14, React 18 |
| Backend | Node.js, Express |
| Testing | Node test runner, Supertest |

## 3. Repository structure

```text
backend/
  src/
    app.js
    server.js
    config/identity.js
    routes/bfhlRoute.js
    services/bfhlProcessor.js
  test/
    bfhlProcessor.test.js
    bfhlRoute.test.js
frontend/
  app/
    layout.js
    page.js
    globals.css
```

## 4. Backend identity configuration

The backend uses `dotenv`. Define these keys in `backend/.env` (values intentionally redacted):

```env
BFHL_USER_ID=<your_user_id>
BFHL_EMAIL_ID=<your_email_id>
BFHL_COLLEGE_ROLL_NUMBER=<your_college_roll_number>
```

## 5. Local setup

### Backend

```bash
cd backend
npm install
npm run dev
```

Runs at: `http://localhost:3001`

### Frontend

```bash
cd frontend
npm install
```

Configure:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

Use only the backend **base URL** (do not append `/bfhl`).

Run:

```bash
npm run dev
```

Runs at: `http://localhost:3000`

## 6. API contract

### Endpoint

`POST /bfhl`

### Request

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

### Full evaluator sample request

```json
{
  "data": [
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
}
```

### Full expected response for the evaluator sample

```json
{
  "user_id": "johndoe_17091999",
  "email_id": "john.doe@college.edu",
  "college_roll_number": "21CS1001",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": {
            "D": {}
          },
          "C": {
            "E": {
              "F": {}
            }
          }
        }
      },
      "depth": 4
    },
    {
      "root": "X",
      "tree": {},
      "has_cycle": true
    },
    {
      "root": "P",
      "tree": {
        "P": {
          "Q": {
            "R": {}
          }
        }
      },
      "depth": 3
    },
    {
      "root": "G",
      "tree": {
        "G": {
          "H": {},
          "I": {}
        }
      },
      "depth": 2
    }
  ],
  "invalid_entries": ["hello", "1->2", "A->"],
  "duplicate_edges": ["G->H"],
  "summary": {
    "total_trees": 3,
    "total_cycles": 1,
    "largest_tree_root": "A"
  }
}
```

### Response includes

- `user_id`
- `email_id`
- `college_roll_number`
- `hierarchies`
- `invalid_entries`
- `duplicate_edges`
- `summary`

## 7. Core processing guarantees

- Accepts only edges in `X->Y` format (`X`,`Y` uppercase A–Z)
- Trims input whitespace before validation
- Rejects self-loops (`A->A`) as invalid
- Keeps first duplicate edge only and reports duplicates
- Enforces first-parent-wins for multi-parent children
- Supports multiple disconnected hierarchy groups
- Detects cycles and marks cyclic groups without fake depth metadata
- Chooses `largest_tree_root` via max depth, then lexicographic tie-break

## 8. Quality and operations

- Service root endpoint: `GET /`
- Health endpoint: `GET /health`
- Render cron health endpoint: `GET /health/render-cron`
- CORS enabled for API consumption
- Stateless service model suitable for horizontal scaling
- Clear error payloads for client-side reliability

## 9. Deployment readiness

- Deploy backend and frontend independently (recommended for scale and reliability)
- Set backend env vars: `BFHL_USER_ID`, `BFHL_EMAIL_ID`, `BFHL_COLLEGE_ROLL_NUMBER`
- Set frontend env var: `NEXT_PUBLIC_API_BASE_URL`
- Vercel project root directory: `frontend` (contains `vercel.json` for Next.js framework config)
- For Render Cron Jobs, set ping URL to:
  - `<your-backend-base-url>/health/render-cron`
  - Method: `GET`
  - Expected HTTP status: `200`

## 10. Submission artifacts

1. Hosted API URL (`<base-url>/bfhl`)
2. Hosted frontend URL
3. Public GitHub repository URL

---

This submission reflects how I approach software engineering in professional environments: ownership, clarity, testability, and long-term maintainability.
