from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1.addresses import router as addresses_router
from app.api.v1.admin import router as admin_router
from app.api.v1.admin_payments import router as admin_payments_router
from app.api.v1.auth import router as auth_router
from app.api.v1.catalog import router as catalog_router
from app.api.v1.driver import router as driver_router
from app.api.v1.orders import router as orders_router
from app.api.v1.stock import router as stock_router
from app.api.v1.vendor import router as vendor_router
from app.api.v1.warehouse import router as warehouse_router
from app.api.v1.webhooks import router as webhooks_router
from app.core.config import (
    DEFAULT_SECRET_KEY,
    DEFAULT_WEBHOOK_SECRET,
    get_settings,
)

settings = get_settings()
if settings.app_env != "development":
    if (
        settings.secret_key == DEFAULT_SECRET_KEY
        or settings.secret_key.lower().startswith("replace-with-")
        or len(settings.secret_key) < 32
    ):
        raise RuntimeError("A strong SECRET_KEY must be configured outside development")
    if (
        settings.webhook_secret == DEFAULT_WEBHOOK_SECRET
        or settings.webhook_secret.lower().startswith("replace-with-")
        or len(settings.webhook_secret) < 32
    ):
        raise RuntimeError(
            "A strong WEBHOOK_SECRET must be configured outside development"
        )

app = FastAPI(title=settings.app_name, version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(
    _request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    if isinstance(exc.detail, dict):
        error = exc.detail
    else:
        error = {
            "code": "http_error",
            "message": str(exc.detail),
        }
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": error},
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "validation_error",
                "message": "Request validation failed.",
                "details": jsonable_encoder(exc.errors()),
            }
        },
    )


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth_router, prefix="/api/v1")
app.include_router(addresses_router, prefix="/api/v1")
app.include_router(catalog_router, prefix="/api/v1")
app.include_router(orders_router, prefix="/api/v1")
app.include_router(warehouse_router, prefix="/api/v1")
app.include_router(driver_router, prefix="/api/v1")
app.include_router(vendor_router, prefix="/api/v1")
app.include_router(stock_router, prefix="/api/v1")
app.include_router(webhooks_router, prefix="/api/v1")
app.include_router(admin_payments_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
