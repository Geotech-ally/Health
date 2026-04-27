from .base import *  # noqa: F401,F403


ALLOWED_HOSTS = ['127.0.0.1', 'localhost', '.ngrok-free.app']


DEBUG = True
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'health_db',
        'USER': 'health_user',
        'PASSWORD': 'password123',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
