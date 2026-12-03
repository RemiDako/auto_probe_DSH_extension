"""Common setup for the private-network REST applications."""

from fastapi import FastAPI


def api_app(title: str, **kwargs: object) -> FastAPI:
    return FastAPI(
        title=title,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        redirect_slashes=False,
        **kwargs,
    )
