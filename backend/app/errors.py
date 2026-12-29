class AppError(Exception):
    """An error to show the user: a message, and optionally one message per field."""

    def __init__(self, status: int, message: str, errors: dict[str, str] | None = None):
        super().__init__(message)
        self.status, self.message, self.errors = status, message, errors or {}


def invalid(field: str, message: str) -> AppError:
    return AppError(422, message, {field: message})
