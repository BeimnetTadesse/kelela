"""Serve the built website from the API service (one address for the website and the API)."""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse

APK = "application/vnd.android.package-archive"


def mount_website(app: FastAPI, folder: str) -> None:
    """Add the catch-all route. Call after every API route is registered."""
    web = Path(folder).resolve()

    @app.api_route("/{path:path}", methods=["GET", "HEAD"], include_in_schema=False)
    def website(path: str) -> FileResponse:
        # An unknown API address stays "not found"; it never returns the web page.
        if path == "api" or path.startswith("api/"):
            raise HTTPException(404)
        file = (web / path).resolve()
        if file.is_relative_to(web) and file.is_file():
            if path.startswith("downloads/"):
                return FileResponse(file, media_type=APK)
            if path.startswith("assets/"):  # file names change with their content
                return FileResponse(file, headers={"Cache-Control": "public, max-age=31536000, immutable"})
            return FileResponse(file)
        if path.startswith(("downloads/", "assets/", "screens/")):
            raise HTTPException(404)
        return FileResponse(web / "index.html")  # the website's own pages, such as /provider/login
