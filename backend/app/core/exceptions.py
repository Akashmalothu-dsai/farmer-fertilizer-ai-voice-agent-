from typing import Any, Optional


class AppException(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 400,
        error_code: str = "BAD_REQUEST",
        details: Optional[dict[str, Any]] = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
        self.details = details or {}


class NotFoundError(AppException):
    def __init__(self, message: str, error_code: str = "NOT_FOUND", details: Optional[dict[str, Any]] = None):
        super().__init__(message, status_code=404, error_code=error_code, details=details)


class UnauthorizedError(AppException):
    def __init__(self, message: str = "Authentication required", error_code: str = "UNAUTHORIZED"):
        super().__init__(message, status_code=401, error_code=error_code)


class ForbiddenError(AppException):
    def __init__(self, message: str = "Access denied", error_code: str = "FORBIDDEN"):
        super().__init__(message, status_code=403, error_code=error_code)


class ConflictError(AppException):
    def __init__(self, message: str, error_code: str = "CONFLICT", details: Optional[dict[str, Any]] = None):
        super().__init__(message, status_code=409, error_code=error_code, details=details)


class ValidationError(AppException):
    def __init__(self, message: str, error_code: str = "VALIDATION_ERROR", details: Optional[dict[str, Any]] = None):
        super().__init__(message, status_code=422, error_code=error_code, details=details)
