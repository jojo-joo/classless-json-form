# Architecture

A c-jsonforms form is driven by two artifacts sent by the backend: the model and the view. The frontend renders them with the bundled runtime, submits the resulting data, and renders the validation result returned by the backend.

The model and view are loaded once when the server starts and stay fixed for its lifetime. Only the data is re-read and fetched when switching forms.

```mermaid
sequenceDiagram
    autonumber
    participant FE as Frontend
    participant BE as Backend

    BE->>FE: Send model + view
    FE->>FE: Render the received model and view with c-jsonforms
    FE->>BE: Submit data
    BE->>BE: Validate the JSON data against the model
    alt Data is valid
        BE-->>FE: Send success
    else Data is invalid
        BE-->>FE: Send validation errors
    end
    FE->>FE: Render success or errors
```
