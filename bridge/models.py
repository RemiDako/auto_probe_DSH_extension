"""Shared typed API contract and fixed route paths."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictBool, model_validator

STATUS_PATH = "/api/v1/status"
LED_PATH = "/api/v1/led"
HEALTH_PATH = "/health"
PING_PATH = "/api/v1/ping"


class _Document(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Health(_Document):
    ok: StrictBool


class Ping(_Document):
    value: Literal["PI_PONG"]


class Status(_Document):
    hostname: Annotated[str, Field(min_length=1)]
    model: Annotated[str, Field(min_length=1)]
    uptime_seconds: Annotated[float, Field(ge=0, allow_inf_nan=False)]


class LedUpdate(_Document):
    on: StrictBool


class LedState(_Document):
    available: StrictBool
    writable: StrictBool
    on: StrictBool | None

    @model_validator(mode="after")
    def validate_availability(self) -> "LedState":
        if self.available != (self.on is not None) or (self.writable and not self.available):
            raise ValueError("inconsistent LED availability")
        return self
