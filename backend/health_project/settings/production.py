import dj_database_url
from .base import *  # noqa: F401,F403


DEBUG = False
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True

# Use DATABASE_URL environment variable for production
DATABASES = {
    'default': dj_database_url.config(
        default='postgresql://localhost/health_db',
        conn_max_age=600,
        conn_health_checks=True,
    )
}

