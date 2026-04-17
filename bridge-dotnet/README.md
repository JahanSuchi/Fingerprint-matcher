FingerprintBridge (.NET 8 minimal API)

This service bridges Futronic FS50 native DLL (C API) to simple HTTP endpoints for your Spring Boot app.

Run

1. Install .NET 8 SDK and Futronic drivers/SDK.
2. Place `ftrapi.dll` (and dependencies) in either the service directory, `%WINDIR%\System32`, or add its folder to `%PATH%`.
3. From `bridge-dotnet/FingerprintBridge`:

```
dotnet run
```

It listens on `http://localhost:5055`.

Endpoints

- GET /health – service status
- POST /api/capture – returns raw image bytes and metadata
- POST /api/enroll – captures and returns a template (byte[])

Notes

- P/Invoke signatures are minimal and may need adjustment to your SDK headers (`FTRAPI.h`).
- Ensure exclusive access to the scanner; other apps can block capture.

