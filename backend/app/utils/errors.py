class AppError(Exception):
    """Application error with an HTTP status code."""

    def __init__(self, message: str, status_code: int = 400, detail: str | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.detail = detail


class NotFoundError(AppError):
    def __init__(self, message: str = "Record not found"):
        super().__init__(message, status_code=404)


class DataError(AppError):
    def __init__(self, message: str, detail: str | None = None):
        super().__init__(message, status_code=422, detail=detail)
