"""
Compatibility shim for editors and tooling.

The active runtime settings live in the ``health_project.settings`` package.
Use ``health_project.settings.development`` or
``health_project.settings.production`` as ``DJANGO_SETTINGS_MODULE``.
"""

from .settings.development import *  # noqa: F401,F403
