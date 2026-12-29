# PROMANAGE

A small Kanban board for managing personal projects. Create a project, add tasks and drag them between Requested, To do, In Progress and Done. React renders the board; Express validates requests; MongoDB stores projects with embedded tasks.

## Run locally

Use Node.js 22 and a running local MongoDB instance. In two terminals:

```sh
cd backend
npm ci
# Copy .env.example to .env if you want to change the defaults.
npm start
```

```sh
cd Frontend
npm ci
npm start
```

Open http://localhost:3000. Create a project, add two tasks, move one to Done, and refresh to check persistence. The API defaults to http://127.0.0.1:9000. Set REACT_APP_API_URL in Frontend/.env for a different local API port.

## Checks

Run `npm test` in backend and `npm test -- --watchAll=false` in Frontend. Run `npm run build` in Frontend. Backend route tests use a small fake model so validation and failed saves can be checked without a database; the manual flow above still needs MongoDB.

## Limits and next steps

This is a single-user local learning project. The API binds to loopback and has no account system or per-user ownership. Do not expose it publicly; adding proper authentication and ownership would be a separate feature. Concurrent edits from multiple browser sessions can overwrite a board. Attachments and team collaboration are not implemented.

## What changed

Cancel controls no longer submit forms. API URLs are configurable. Invalid IDs and missing records have useful errors. Drag-and-drop saves one complete board and waits for MongoDB before reporting success. Startup waits for the database. Local configuration is ignored. See [change notes](docs/CHANGES.md) for an explanation you can demonstrate.

Board saves use Mongoose optimistic concurrency to reject stale concurrent saves with HTTP 409; refresh before retrying. Duplicate named columns are rejected. The edit dialog reuses the existing form, and project deletion asks for confirmation. This remains a local single-user board; Internet deployment needs an authentication and project-ownership design.

## No-backend portfolio demo

On Vercel choose the `Frontend` root directory and Create React App preset. Its `vercel.json` enables `REACT_APP_DEMO_MODE=true` for the build. The existing project and task forms, drag-and-drop board and edit/delete actions use browser localStorage instead of the Express API. No MongoDB, account, external service or environment variables are needed for this demo. To try locally: `cd Frontend && REACT_APP_DEMO_MODE=true npm start` (on Windows set the variable in your shell first). Data stays in this browser, is not synchronized across devices, and may disappear when browser storage is cleared. Use synthetic data; this is not a collaborative production service. The original MongoDB-backed local mode remains the default outside the demo build.
