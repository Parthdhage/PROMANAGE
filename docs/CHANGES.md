# Changes and explanation

- **Cancel:** a button inside a form defaults to submit. Giving secondary buttons `type="button"` prevents accidental writes. The React test clicks Cancel and checks that the submit handler did not run.
- **API client:** all components use one Axios instance. The base URL comes from an environment variable so changing ports does not mean editing every component. Network and validation errors share a readable message.
- **Persistence:** reordering validates that each existing task appears exactly once, updates its stage/order, and awaits one document save. Previously asynchronous writes continued after the response was sent.
- **Errors:** malformed IDs return 400, missing records 404, invalid fields 422 and duplicate project titles 409. Internal failures return 500 without a database stack trace.
- **Local scope:** the server listens only on this computer. This does not implement authentication; explain it as a personal board, not a secure multi-user service.
- **Demonstration:** run MongoDB, create a project and two tasks, drag one to Done and refresh. Click Cancel with completed form fields and confirm that no record is created.

The existing project structure and frontend design were retained. The cleanup was made with coding-assistant help; understand and run the examples before describing the changes as work you can explain.
