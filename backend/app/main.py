from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from app import db
from app.errors import AppError
from app.routers import activities, contacts, dashboard, deals, organizations


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init()
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
for module in (organizations, contacts, deals, activities, dashboard):
    app.include_router(module.router, prefix="/api")


def error_response(status: int, message: str, errors: dict[str, str]) -> JSONResponse:
    return JSONResponse({"message": message, "errors": errors}, status_code=status)


@app.exception_handler(AppError)
def app_error(_: Request, error: AppError):
    return error_response(error.status, error.message, error.errors)


@app.exception_handler(RequestValidationError)
@app.exception_handler(ValidationError)
def invalid_fields(_: Request, error: RequestValidationError | ValidationError):
    errors = {str(e["loc"][-1]) if e["loc"] else "body": e["msg"] for e in error.errors()}
    return error_response(422, "Check the marked fields.", errors)


@app.get("/api/health")
def health():
    return {"status": "ok"}
