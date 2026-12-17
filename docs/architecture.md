# Architecture

A c-jsonforms form is driven by two artifacts sent by the backend: the model and the view. The frontend renders them with the bundled runtime. Data moves over two form-level JSON endpoints: `upload` (client to server) and `download` (server to client).

The model and view are loaded once when the server starts and stay fixed for its lifetime. Only the data is read and replaced at runtime.

```mermaid
sequenceDiagram
    autonumber
    participant FE as Frontend
    participant BE as Backend

    BE->>FE: Send model + view
    FE->>FE: Render the received model and view with c-jsonforms
    opt form has download with auto enabled
        FE->>BE: GET download.url
        BE-->>FE: JSON data for the whole model
        FE->>FE: Replace data and re-render
    end
    opt user clicks a button with action upload
        FE->>BE: POST or PUT upload.url with the JSON value at its scope
        alt 2xx with JSON
            BE-->>FE: JSON value for the same scope
            FE->>FE: Replace that scope and re-render
        else 204 or empty body
            BE-->>FE: No new data
            FE->>FE: Keep current data
        else non-2xx
            BE-->>FE: Error
            FE->>FE: Keep current data and log the error
        end
    end
    opt user clicks a button with action download
        FE->>BE: GET download.url
        BE-->>FE: JSON value for the button scope
        FE->>FE: Replace that scope and re-render
    end
```

Buttons are configured with `options.action`: `"upload"` sends the current JSON value at their scope, while `"download"` fetches a new value for it. A button without an action is display-only. `format: "buttons"` sends the const value of the clicked enum option instead.
