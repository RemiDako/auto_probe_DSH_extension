"""Shared typed API contract and fixed route paths."""

from typing import Annotated, Literal
from unicodedata import category

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator, model_validator

STATUS_PATH = "/api/v1/status"
LED_PATH = "/api/v1/led"
HEALTH_PATH = "/health"
PING_PATH = "/api/v1/ping"
PAD_SELECTION_PATH = "/api/v1/pcb/pad-selection"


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


CoordinateMm = Annotated[float, Field(ge=-1_000_000, le=1_000_000, allow_inf_nan=False)]


class PadSelection(_Document):
    pad_id: Annotated[str, Field(min_length=1, max_length=128)]
    x_mm: CoordinateMm
    y_mm: CoordinateMm

    @field_validator("pad_id")
    @classmethod
    def validate_pad_id(cls, value: str) -> str:
        if not value.strip() or any(category(char) in {"Cc", "Cf", "Cs", "Zl", "Zp"} for char in value):
            raise ValueError("pad_id must contain visible text and no control characters")
        return value


class PadSelectionReceipt(PadSelection):
    received: Literal[True]

    @field_validator("received", mode="before")
    @classmethod
    def validate_received(cls, value: object) -> object:
        if value is not True:
            raise ValueError("received must be true")
        return value


class LedState(_Document):
    available: StrictBool
    writable: StrictBool
    on: StrictBool | None

    @model_validator(mode="after")
    def validate_availability(self) -> "LedState":
        if self.available != (self.on is not None) or (self.writable and not self.available):
            raise ValueError("inconsistent LED availability")
        return self
